import { createClient } from "@supabase/supabase-js";
export const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization,apikey,content-type,x-client-info",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
export function json(v: unknown, status = 200) {
  return new Response(JSON.stringify(v), { status, headers });
}
export async function context(req: Request) {
  const token = req.headers.get("Authorization") || "";
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    {
      global: { headers: { Authorization: token } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const {
    data: { user },
    error,
  } = await db.auth.getUser(token.replace(/^Bearer /i, ""));
  if (error || !user) throw new Response(null, { status: 401, headers });
  return { db, user, token };
}
export async function quota(db: ReturnType<typeof createClient<any>>) {
  const { data, error } = await db.rpc("consume_ai_quota");
  if (error || !data) throw new Response(null, { status: 429, headers });
}
export async function bounded(req: Request, max: number) {
  const reader = req.body?.getReader();
  if (!reader) throw new Response(null, { status: 400, headers });
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new Response(null, { status: 413, headers });
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const v of chunks) {
    bytes.set(v, offset);
    offset += v.length;
  }
  return bytes;
}
export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { headers });
    if (req.method !== "POST") return json({ error: "POST required" }, 405);
    try {
      return await handler(req);
    } catch (e) {
      if (!(e instanceof Response)) {
        const diagnostic = e instanceof Error
          ? {
              name: e.name,
              stack: e.stack?.split("\n").slice(0, 5),
              zodIssues: e.name === "ZodError"
                ? (e as Error & { issues?: Array<{ path?: (string | number)[]; code?: string }> }).issues?.map((issue) => ({
                    path: issue.path,
                    code: issue.code,
                  }))
                : undefined,
            }
          : { kind: typeof e };
        console.error("Plan request failed", diagnostic);
      }
      return e instanceof Response
        ? e
        : json(
            {
              error: "The operation could not be completed.",
              reason:
                e instanceof Error
                  ? e.name === "ZodError"
                    ? "Invalid structured input"
                    : e.name === "TypeError"
                      ? "Invalid service response"
                      : "Validation failed"
                  : "Data service error",
            },
            400,
          );
    }
  });
}
