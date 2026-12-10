import { supabase } from "@/src/lib/supabase";

export type ItemStatus = "active" | "done" | "archived";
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
    deadlineDate?: string;
    deadlineType?: string;
    calendarItemId?: string;
    linkedItemId?: string;
    purchasePriority?: "essential" | "normal" | "wishlist";
    budgetMinor?: number;
    budgetCurrency?: string;
    habit?: { frequency: "daily" | "weekly" | "custom"; target: number; measurement: "completion" | "minutes" | "hours" | "quantity" | "distance" | "pages" | "litres" | "sessions"; unit?: string; weekdays?: number[]; startDate: string; endDate?: string; paused?: boolean; strictLimit?: boolean; startOfWeek?: number };
    habitLogs?: { at: string; period: string; value: number; unit?: string }[];
    repeat?: string;
    location?: string;
    list?: string;
    group?: string;
    completedAt?: string;
    completionHistory?: string[];
    completions?: string[];
    [key: string]: unknown;
  };
  created: string;
  updated: string;
  source: string | null;
};

type ItemRow = { payload: PlanItem; revision: number };

export function localDayKey(date: Date, zone?: string): string {
  const timeZone = zone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export async function listPlanItems(
  category?: string,
  statuses: ItemStatus[] = ["active"],
): Promise<PlanItem[]> {
  if (!supabase) throw new Error("Plan is not connected to Supabase.");
  let query = supabase
    .from("personal_items")
    .select("payload")
    .in("status", statuses)
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((row) => row.payload as PlanItem);
}

export async function getCategoryCounts(): Promise<Record<string, { active: number; done: number; archived: number }>> {
  if (!supabase) throw new Error("Plan is not connected to Supabase.");
  const { data, error } = await supabase
    .from("personal_items")
    .select("category,status")
    .in("status", ["active", "done", "archived"])
    .limit(5000);
  if (error) throw error;
  const counts: Record<string, { active: number; done: number; archived: number }> = {};
  for (const row of data || []) {
    const category = String(row.category);
    counts[category] ||= { active: 0, done: 0, archived: 0 };
    if (row.status === "active" || row.status === "done" || row.status === "archived") {
      const status = row.status as "active" | "done" | "archived";
      counts[category][status] += 1;
    }
  }
  return counts;
}

export async function setPlanItemStatus(
  id: string,
  nextStatus: "done" | "active" | "archived",
): Promise<PlanItem> {
  if (!supabase) throw new Error("Plan is not connected to Supabase.");
  const { data: row, error: readError } = await supabase
    .from("personal_items")
    .select("payload,revision")
    .eq("id", id)
    .maybeSingle();
  if (readError) throw readError;
  if (!row) throw new Error("This item is no longer available.");
  const current = row as ItemRow;
  const now = new Date().toISOString();
  const item = current.payload;
  const history = Array.isArray(item.data.completionHistory)
    ? item.data.completionHistory.filter((v): v is string => typeof v === "string")
    : [];
  let updated: PlanItem = {
    ...item,
    status: nextStatus,
    updated: now,
    data: { ...item.data },
  };
  if (nextStatus === "done") {
    if (item.category === "habit") {
      const occurrences = Array.isArray(item.data.completions)
        ? item.data.completions.filter((v): v is string => typeof v === "string")
        : [];
      const day = localDayKey(new Date(now), typeof item.data.zone === "string" ? item.data.zone : undefined);
      if (!occurrences.some((value) => value.slice(0, 10) === day)) {
        updated.data.completions = [...occurrences, now].slice(-5000);
        updated.data.completedAt = now;
      }
      updated.status = "active";
    } else {
      updated.data.completedAt = now;
      updated.data.completionHistory = [...history, now].slice(-5000);
      if (item.category === "shopping") {
        const logs = Array.isArray(item.data.logs) ? item.data.logs.filter((v): v is string => typeof v === "string") : [];
        updated.data.logs = [...logs, now].slice(-5000);
      }
    }
  } else if (nextStatus === "active" && item.category !== "habit") {
    delete updated.data.completedAt;
  }
  const { data: saved, error: saveError } = await supabase.rpc("write_item", {
    p_item: updated,
    p_expected: Number(current.revision),
  });
  if (saveError) throw saveError;
  if (saved === null || saved === undefined) throw new Error("The item could not be updated.");
  if (item.category === "shopping" && typeof item.data.calendarItemId === "string") {
    const { data: calendarRow, error: calendarReadError } = await supabase
      .from("personal_items")
      .select("payload,revision")
      .eq("id", item.data.calendarItemId)
      .maybeSingle();
    if (calendarReadError) throw calendarReadError;
    if (calendarRow) {
      const calendar = calendarRow as ItemRow;
      const calendarPayload = calendar.payload;
      const calendarNow = new Date().toISOString();
      const calendarHistory = Array.isArray(calendarPayload.data.completionHistory)
        ? calendarPayload.data.completionHistory.filter((v): v is string => typeof v === "string")
        : [];
      const nextCalendar: PlanItem = {
        ...calendarPayload,
        status: nextStatus,
        updated: calendarNow,
        data: { ...calendarPayload.data },
      };
      if (nextStatus === "done") {
        nextCalendar.data.completedAt = calendarNow;
        nextCalendar.data.completionHistory = [...calendarHistory, calendarNow].slice(-5000);
      } else if (nextStatus === "active") {
        delete nextCalendar.data.completedAt;
      }
      const { data: calendarSaved, error: calendarSaveError } = await supabase.rpc("write_item", {
        p_item: nextCalendar,
        p_expected: Number(calendar.revision),
      });
      if (calendarSaveError) throw calendarSaveError;
      if (calendarSaved === null || calendarSaved === undefined) throw new Error("The linked calendar deadline could not be updated.");
    }
  }
  return updated;
}


export async function updatePlanItemData(
  id: string,
  patch: Record<string, unknown>,
): Promise<PlanItem> {
  if (!supabase) throw new Error("Plan is not connected to Supabase.");
  const { data: row, error: readError } = await supabase
    .from("personal_items")
    .select("payload,revision")
    .eq("id", id)
    .maybeSingle();
  if (readError) throw readError;
  if (!row) throw new Error("This item is no longer available.");
  const current = row as ItemRow;
  const updated: PlanItem = {
    ...current.payload,
    updated: new Date().toISOString(),
    data: { ...current.payload.data, ...patch },
  };
  const { data: saved, error: saveError } = await supabase.rpc("write_item", {
    p_item: updated,
    p_expected: Number(current.revision),
  });
  if (saveError) throw saveError;
  if (saved === null || saved === undefined) throw new Error("The item could not be updated.");
  return updated;
}
