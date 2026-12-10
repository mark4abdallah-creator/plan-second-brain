import { localDayKey, PlanItem, updatePlanItemData } from "@/src/lib/items";

export type HabitFrequency = "daily" | "weekly" | "custom";
export type HabitSummary = {
  period: string;
  current: number;
  target: number;
  remaining: number;
  complete: boolean;
  dayKey: string;
};

function isoWeek(dayKey: string): string {
  const [year, month, day] = dayKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const weekYear = date.getUTCFullYear();
  const first = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil((((date.getTime() - first.getTime()) / 86400000) + 1) / 7);
  return String(weekYear) + "-W" + String(week).padStart(2, "0");
}

export function getHabitSummary(item: PlanItem, now = new Date()): HabitSummary | null {
  const habit = item.data.habit;
  if (!habit || habit.paused) return null;
  const dayKey = localDayKey(now, typeof item.data.zone === "string" ? item.data.zone : undefined);
  if (dayKey < habit.startDate || (habit.endDate && dayKey > habit.endDate)) return null;
  const weekly = habit.frequency !== "daily";
  const period = weekly ? isoWeek(dayKey) : dayKey;
  const completions = Array.isArray(item.data.completions) ? item.data.completions : [];
  const logs = Array.isArray(item.data.habitLogs) ? item.data.habitLogs : [];
  const current = habit.measurement === "completion" || habit.measurement === "sessions"
    ? weekly
      ? completions.filter((at) => isoWeek(localDayKey(new Date(at), typeof item.data.zone === "string" ? item.data.zone : undefined)) === period).length
      : completions.some((at) => localDayKey(new Date(at), typeof item.data.zone === "string" ? item.data.zone : undefined) === dayKey) ? 1 : 0
    : logs.filter((log) => weekly ? log.period === period : localDayKey(new Date(log.at), typeof item.data.zone === "string" ? item.data.zone : undefined) === dayKey)
      .reduce((sum, log) => sum + log.value, 0);
  return {
    period,
    current,
    target: habit.target,
    remaining: Math.max(0, habit.target - current),
    complete: current >= habit.target,
    dayKey,
  };
}

export async function recordHabitProgress(item: PlanItem, value?: number): Promise<PlanItem> {
  const habit = item.data.habit;
  if (!habit) throw new Error("This record is not a configured habit.");
  if (habit.paused) throw new Error("This habit is paused.");
  const summary = getHabitSummary(item);
  if (!summary) throw new Error("This habit is outside its active dates.");
  const now = new Date().toISOString();
  const completions = Array.isArray(item.data.completions) ? [...item.data.completions] : [];
  const logs = Array.isArray(item.data.habitLogs) ? [...item.data.habitLogs] : [];
  const measurable = !["completion", "sessions"].includes(habit.measurement);
  if (measurable) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
      throw new Error("Enter a valid progress amount.");
    }
    const entry = { at: now, period: summary.period, value, ...(habit.unit ? { unit: habit.unit } : {}) };
    if (habit.frequency === "daily") {
      const index = logs.findIndex((log) => localDayKey(new Date(log.at), typeof item.data.zone === "string" ? item.data.zone : undefined) === summary.dayKey);
      if (index >= 0) logs[index] = entry;
      else logs.push(entry);
    } else {
      logs.push(entry);
    }
    return updatePlanItemData(item.id, { habitLogs: logs.slice(-5000) });
  }
  if (habit.frequency === "daily") {
    const already = completions.some((at) => localDayKey(new Date(at), typeof item.data.zone === "string" ? item.data.zone : undefined) === summary.dayKey);
    if (!already) completions.push(now);
  } else {
    if (habit.strictLimit && summary.complete) throw new Error("This week's target has already been reached.");
    completions.push(now);
  }
  return updatePlanItemData(item.id, { completions: completions.slice(-5000), completedAt: now });
}

export function habitPeriodLabel(item: PlanItem, summary: HabitSummary): string {
  const habit = item.data.habit;
  if (!habit) return "";
  return habit.frequency === "daily"
    ? summary.current >= summary.target ? "Completed today" : "Today"
    : summary.complete ? "Weekly target reached" : summary.remaining + " remaining this week";
}
