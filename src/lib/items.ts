import { supabase } from "@/src/lib/supabase";

export type PlanItem = {
  id: string;
  category: string;
  title: string;
  status: "active" | "done" | "archived" | "deleted";
  favorite: boolean;
  data: {
    body?: string;
    starts?: string;
    ends?: string;
    deadline?: boolean;
    repeat?: string;
    location?: string;
    list?: string;
    [key: string]: unknown;
  };
  created: string;
  updated: string;
  source: string | null;
};

export async function listPlanItems(category?: string): Promise<PlanItem[]> {
  if (!supabase) throw new Error("Plan is not connected to Supabase.");
  let query = supabase
    .from("personal_items")
    .select("payload")
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(200);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((row) => row.payload as PlanItem);
}
