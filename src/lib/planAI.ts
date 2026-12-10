import * as Crypto from "expo-crypto";
import { supabase } from "@/src/lib/supabase";

export type OrganiseAction = {
  id: string;
  type: string;
  category: string;
  title: string;
  target: string | null;
  confidence: number;
  confirm: boolean;
};

export type OrganiseResult = {
  source: string;
  mode: string;
  replyId: string;
  text: string;
  refs: string[];
  changes: Array<{ id: string; before: unknown; after: unknown }>;
  proposals: OrganiseAction[];
  items: Array<{ id: string; category: string; title: string; status: string; data: Record<string, unknown> }>;
};

function languageCode() {
  const locale = Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase();
  const prefix = locale.split("-")[0];
  return prefix === "fr" || prefix === "es" ? prefix : "en";
}

export async function organiseMessage(text: string): Promise<OrganiseResult> {
  if (!supabase) throw new Error("Plan is not connected to its Supabase project.");
  const source = Crypto.randomUUID();
  const { data, error } = await supabase.functions.invoke("organise", {
    body: {
      source,
      text: text.trim(),
      language: languageCode(),
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      morning: "08:00",
      memory: true,
      semantic: false,
      capturedAt: new Date().toISOString(),
      previousReply: "",
      shoppingRules: [],
      contextIds: [],
      consent: true,
    },
  });
  if (error) throw new Error(error.message || "Plan could not process this message.");
  if (!data || typeof data !== "object" || typeof data.text !== "string") {
    throw new Error("Plan received an invalid response. Your message remains saved locally.");
  }
  return { ...(data as OrganiseResult), source };
}

export async function approveOrganiseAction(
  source: string,
  actionId: string,
): Promise<OrganiseResult> {
  if (!supabase) throw new Error("Plan is not connected to its Supabase project.");
  const { data, error } = await supabase.functions.invoke("approve-action", {
    body: { source, actionId, consent: true },
  });
  if (error) throw new Error(error.message || "Plan could not save this approved change.");
  if (!data || typeof data !== "object" || typeof data.text !== "string") {
    throw new Error("Plan received an invalid approval response.");
  }
  return { ...(data as OrganiseResult), source };
}
