import { secret } from "./domain.ts";
export async function embeddings(texts: string[]) {
  if (!texts.length) return [];
  if (
    Deno.env.get("PLAN_SEMANTIC_SEARCH") !== "true" ||
    !Deno.env.get("OPENAI_API_KEY")
  )
    throw Error("Semantic retrieval unconfigured");
  if (texts.some(secret)) throw Error("Sensitive input");
  const r = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: "Bearer " + Deno.env.get("OPENAI_API_KEY"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      dimensions: 1536,
      input: texts.map((t) => t.slice(0, 2500)),
    }),
  });
  if (!r.ok) throw Error("Embedding service unavailable");
  const data = (await r.json()).data;
  if (!Array.isArray(data) || data.length !== texts.length)
    throw Error("Missing embedding");
  return data
    .sort((a, b) => a.index - b.index)
    .map((v) => {
      if (
        !Array.isArray(v.embedding) ||
        v.embedding.length !== 1536 ||
        !v.embedding.every(Number.isFinite)
      )
        throw Error("Invalid embedding");
      return v.embedding as number[];
    });
}
