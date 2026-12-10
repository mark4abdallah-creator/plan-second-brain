import { z } from "zod";
import {
  actionSchema,
  blank,
  execute,
  recordSchema,
  uuid,
} from "../_shared/domain.ts";
import { bounded, context, json, serve } from "../_shared/http.ts";

const input = z.object({
  source: uuid,
  actionId: uuid,
  consent: z.literal(true),
});

serve(async (req) => {
  const { db, user } = await context(req);
  const body = JSON.parse(new TextDecoder().decode(await bounded(req, 8000)));
  const v = input.parse(body);

  // The action ID is also the idempotency key for this approval.
  const prior = await db
    .from("ai_actions")
    .select("result")
    .eq("owner_id", user.id)
    .eq("source", v.actionId)
    .maybeSingle();
  if (prior.error) throw prior.error;
  if (prior.data) return json(prior.data.result);

  const request = await db
    .from("ai_actions")
    .select("result")
    .eq("owner_id", user.id)
    .eq("source", v.source)
    .maybeSingle();
  if (request.error) throw request.error;
  if (!request.data) return json({ error: "Proposal not found." }, 404);

  const original = request.data.result as Record<string, unknown>;
  const proposals = Array.isArray(original.proposals) ? original.proposals : [];
  const candidate = proposals.find(
    (entry: unknown) =>
      !!entry &&
      typeof entry === "object" &&
      (entry as Record<string, unknown>).id === v.actionId,
  );
  if (!candidate) return json({ error: "This proposal is no longer available." }, 404);

  const action = actionSchema.parse(candidate);
  if (action.source !== v.source)
    return json({ error: "The proposal does not match this request." }, 422);

  const rows = await db
    .from("personal_items")
    .select("id,payload,revision")
    .eq("owner_id", user.id)
    .eq("status", "active")
    .limit(1000);
  if (rows.error) throw rows.error;

  const book = blank(v.source);
  book.items = (rows.data || []).map((row) => recordSchema.parse(row.payload));

  let changes: ReturnType<typeof execute>;
  try {
    // Reaching this endpoint is the user's explicit approval.
    changes = execute(book, [action], new Date().toISOString(), () => crypto.randomUUID(), true);
  } catch {
    return json(
      { error: "This proposal may be out of date. Refresh your items and review it again." },
      409,
    );
  }

  const originalRefs = Array.isArray(original.refs) ? original.refs : [];
  const remaining = proposals.filter(
    (entry: unknown) =>
      !entry ||
      typeof entry !== "object" ||
      (entry as Record<string, unknown>).id !== action.id,
  );
  const affected = [...new Set([...originalRefs, ...changes.refs])];
  const result = {
    ...original,
    replyId: crypto.randomUUID(),
    text: changes.changes.length ? "Saved" : "Already saved",
    refs: affected,
    changes: changes.changes,
    proposals: remaining,
    items: book.items.filter((item) => affected.includes(item.id)),
  };

  const applied = await db.rpc("apply_actions", {
    p_source: action.id,
    p_changes: changes.changes.map((change) => ({
      item: change.after,
      expected:
        rows.data?.find((row) => row.id === change.id)?.revision || 0,
    })),
    p_result: result,
  });

  if (applied.error)
    return json(
      { error: "The item changed before this approval could be saved. Review the latest version." },
      409,
    );

  return json(applied.data);
});
