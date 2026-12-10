import { z } from "zod";
import { Temporal } from "@js-temporal/polyfill";
import {
  actionSchema,
  blank,
  execute,
  recordSchema,
  uuid,
  wall,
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
    .in("status", ["active", "done", "archived"])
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

  // Keep approved shopping deadline changes in sync with their linked all-day calendar item.
  const now = new Date().toISOString();
  for (const change of [...changes.changes]) {
    const shopping = book.items.find((item) => item.id === change.id);
    if (!shopping || shopping.category !== "shopping") continue;
    const calendar = book.items.find((item) =>
      item.category === "event" &&
      (item.id === shopping.data.calendarItemId || item.data.linkedItemId === shopping.id)
    );
    const beforeCalendar = calendar ? structuredClone(calendar) : null;
    if (shopping.status !== "active") {
      if (calendar && calendar.status !== shopping.status) {
        const status = shopping.status === "done" ? "done" as const : "archived" as const;
        const after = {
          ...calendar,
          status,
          updated: now,
          data: shopping.status === "done"
            ? { ...calendar.data, completedAt: now, completionHistory: [...(calendar.data.completionHistory || []), now].slice(-5000) }
            : { ...calendar.data },
        };
        Object.assign(calendar, after);
        changes.changes.push({ id: calendar.id, before: beforeCalendar, after });
      }
      continue;
    }
    if (typeof shopping.data.deadlineDate !== "string") {
      if (calendar && calendar.status === "active") {
        const after = { ...calendar, status: "archived" as const, updated: now };
        Object.assign(calendar, after);
        changes.changes.push({ id: calendar.id, before: beforeCalendar, after });
      }
      continue;
    }
    const due = Temporal.PlainDate.from(shopping.data.deadlineDate);
    const zone = typeof shopping.data.zone === "string" ? shopping.data.zone : "UTC";
    const starts = wall(due.toString(), "00:00", zone);
    const ends = wall(due.add({ days: 1 }).toString(), "00:00", zone);
    if (calendar) {
      const after = {
        ...calendar,
        title: "Purchase deadline: " + shopping.title,
        status: "active" as const,
        updated: now,
        data: { ...calendar.data, starts, ends, allDay: true, deadline: true, deadlineType: "shopping" as const, linkedItemId: shopping.id, zone, completedAt: undefined },
      };
      Object.assign(calendar, after);
      shopping.data.calendarItemId = calendar.id;
      changes.changes.push({ id: calendar.id, before: beforeCalendar, after });
    } else {
      const id = crypto.randomUUID();
      const after = recordSchema.parse({
        id, category: "event", title: "Purchase deadline: " + shopping.title, status: "active",
        favorite: false,
        data: { starts, ends, allDay: true, deadline: true, deadlineType: "shopping", linkedItemId: shopping.id, zone, calendarKind: "Personal" },
        created: now, updated: now, source: shopping.source,
      });
      book.items.unshift(after);
      changes.changes.push({ id, before: null, after });
      shopping.data.calendarItemId = id;
    }
    shopping.updated = now;
    change.after = shopping;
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
