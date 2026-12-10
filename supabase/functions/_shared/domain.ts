import { z } from "zod";
import { Temporal } from "@js-temporal/polyfill";

export const categories = [
  "task",
  "reminder",
  "shopping",
  "event",
  "idea",
  "project",
  "note",
  "finance",
  "health",
  "habit",
  "goal",
  "travel",
  "date",
  "contact",
  "home",
  "inventory",
  "entertainment",
  "wishlist",
  "journal",
  "document",
] as const;
export const category = z.enum(categories);
export type Category = z.infer<typeof category>;
export const labels: Record<Category, string> = {
  task: "Tasks",
  reminder: "Reminders",
  shopping: "Shopping",
  event: "Events",
  idea: "Ideas",
  project: "Projects",
  note: "Notes",
  finance: "Money",
  health: "Health",
  habit: "Habits",
  goal: "Goals",
  travel: "Travel",
  date: "Important dates",
  contact: "Contacts",
  home: "Home",
  inventory: "Belongings",
  entertainment: "Recommendations",
  wishlist: "Wishlist",
  journal: "Journal",
  document: "Documents",
};
export const icons: Record<Category, string> = {
  task: "check-square",
  reminder: "bell",
  shopping: "shopping-cart",
  event: "calendar",
  idea: "zap",
  project: "briefcase",
  note: "file-text",
  finance: "credit-card",
  health: "heart",
  habit: "repeat",
  goal: "flag",
  travel: "map",
  date: "gift",
  contact: "users",
  home: "home",
  inventory: "archive",
  entertainment: "bookmark",
  wishlist: "star",
  journal: "book-open",
  document: "file",
};
export const uuid = z.string().uuid();
const date = z.string().datetime({ offset: true });
export const dataSchema = z
  .object({
    body: z.string().max(12000).optional(),
    original: z.string().max(12000).optional(),
    starts: z.string().datetime({ offset: true }).optional(),
    ends: date.optional(),
    zone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          Temporal.Now.zonedDateTimeISO(v);
          return true;
        } catch {
          return false;
        }
      }, "Invalid time zone")
      .optional(),
    calendarKind: z
      .enum(["Personal", "Work", "Health", "Travel", "Home"])
      .optional(),
    deadline: z.boolean().optional(),
    deadlineDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    deadlineType: z.enum(["shopping", "task", "project", "document", "travel", "other"]).optional(),
    calendarItemId: uuid.optional(),
    linkedItemId: uuid.optional(),
    purchasePriority: z.enum(["essential", "normal", "wishlist"]).optional(),
    budgetMinor: z.number().int().min(0).max(1000000000000).optional(),
    budgetCurrency: z.string().regex(/^[A-Z]{3}$/).optional(),
    timePending: z.boolean().optional(),
    snoozeUntil: date.optional(),
    advanceMinutes: z.number().int().min(0).max(525600).optional(),
    allDay: z.boolean().optional(),
    repeat: z.enum(["daily", "weekly", "monthly", "yearly"]).optional(),
    interval: z.number().int().min(1).max(365).optional(),
    until: date.optional(),
    priority: z.enum(["high", "normal", "low"]).optional(),
    duration: z.number().int().min(1).max(1440).optional(),
    location: z.string().max(500).optional(),
    list: z.string().max(100).optional(),
    group: z.string().max(100).optional(),
    quantity: z.string().max(40).optional(),
    unit: z.string().max(40).optional(),
    tags: z.array(z.string().max(60)).max(30).optional(),
    links: z.array(uuid).max(100).optional(),
    dependencies: z.array(uuid).max(100).optional(),
    checks: z
      .array(z.object({ title: z.string().min(1).max(240), done: z.boolean() }))
      .max(100)
      .optional(),
    logs: z.array(z.string().max(80)).max(5000).optional(),
    completedAt: date.optional(),
    completionHistory: z.array(date).max(5000).optional(),
    completions: z.array(date).max(5000).optional(),
    habit: z.object({
      frequency: z.enum(["daily", "weekly", "custom"]),
      target: z.number().finite().positive().max(1000000),
      measurement: z.enum(["completion", "minutes", "hours", "quantity", "distance", "pages", "litres", "sessions"]),
      unit: z.string().max(24).optional(),
      weekdays: z.array(z.number().int().min(1).max(7)).max(7).optional(),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      paused: z.boolean().default(false),
      strictLimit: z.boolean().default(false),
      startOfWeek: z.number().int().min(1).max(7).default(1),
    }).strict().optional(),
    habitLogs: z.array(z.object({ at: date, period: z.string().regex(/^(?:\d{4}-W\d{2}|\d{4}-\d{2}-\d{2})$/), value: z.number().finite().nonnegative(), unit: z.string().max(24).optional() }).strict()).max(5000).optional(),
    reminderDays: z.array(z.number().int().min(0).max(30)).max(5).optional(),
    money: z
      .object({
        minor: z.number().int().min(0).max(1000000000000),
        currency: z.string().regex(/^[A-Z]{3}$/),
        kind: z.enum([
          "expense",
          "income",
          "bill",
          "subscription",
          "lent",
          "borrowed",
          "budget",
          "savings",
        ]),
        group: z.string().max(80),
      })
      .optional(),
    url: z
      .string()
      .url()
      .regex(/^https?:\/\//i)
      .max(2048)
      .optional(),
    target: z.number().finite().optional(),
    progress: z.number().finite().optional(),
    stage: z.string().max(80).optional(),
    fields: z
      .record(
        z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,39}$/),
        z.string().max(2000),
      )
      .refine((v) => Object.keys(v).length <= 30)
      .optional(),
    attachment: z
      .object({
        name: z.string().max(256),
        mime: z.string().max(90),
        size: z
          .number()
          .int()
          .nonnegative()
          .max(8 * 1024 * 1024),
      })
      .optional(),
  })
  .strict();
export const recordSchema = z
  .object({
    id: uuid,
    category,
    title: z.string().trim().min(1).max(240),
    status: z.enum(["active", "done", "archived", "deleted"]),
    favorite: z.boolean(),
    data: dataSchema,
    created: date,
    updated: date,
    source: uuid.nullable(),
  })
  .strict()
  .superRefine((r, c) => {
    if (
      r.data.ends &&
      (!r.data.starts || Date.parse(r.data.ends) <= Date.parse(r.data.starts))
    )
      c.addIssue({ code: "custom", message: "End must follow start" });
    if (r.category === "finance" && !r.data.money)
      c.addIssue({
        code: "custom",
        message: "Financial records require an amount and currency",
      });
  });
export type Item = z.infer<typeof recordSchema>;
export type Data = z.infer<typeof dataSchema>;
export const actionSchema = z
  .object({
    id: uuid,
    type: z.enum([
      "create",
      "update",
      "archive",
      "complete",
      "reschedule",
      "check",
      "link",
      "restore",
    ]),
    category,
    target: uuid.nullable(),
    title: z.string().trim().min(1).max(240),
    data: dataSchema,
    confidence: z.number().min(0).max(1),
    confirm: z.boolean(),
    clarify: z.boolean().optional(),
    expectedUpdated: date.optional(),
    source: uuid,
  })
  .strict();
export type Action = z.infer<typeof actionSchema>;
export type Change = { id: string; before: Item | null; after: Item };
export type Message = {
  id: string;
  thread: string;
  role: "user" | "assistant";
  text: string;
  at: string;
  refs: string[];
  sourceMessage?: string;
  clarifying?: boolean;
  variant?: number;
  pending?: boolean;
  proposals?: Action[];
  changes?: Change[];
  undone?: boolean;
};
export type Preferences = {
  shoppingRules?: { match: string; list: string }[];
  semantic?: boolean;
  alertCategories?: Partial<Record<Category, boolean>>;
  digests?: Partial<
    Record<"morning" | "evening" | "weekly" | "overdue", boolean>
  >;
  language: "en" | "fr" | "es";
  zone: string;
  morning: string;
  workStart: number;
  workEnd: number;
  sleepStart: number;
  sleepEnd: number;
  buffer: number;
  quietStart: number;
  quietEnd: number;
  theme: "system" | "light" | "dark";
  accent: "blue" | "green" | "beige";
  background: "paper" | "white";
  ai: boolean;
  memory: boolean;
  briefing: boolean;
  notifications: boolean;
  lock: boolean;
  calendarId: string;
  retention: number;
};
export function defaults(): Preferences {
  return {
    language: "en",
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    morning: "09:00",
    workStart: 9,
    workEnd: 17,
    sleepStart: 23,
    sleepEnd: 7,
    buffer: 10,
    quietStart: 22,
    quietEnd: 7,
    theme: "system",
    accent: "blue",
    background: "paper",
    ai: false,
    memory: true,
    briefing: true,
    notifications: false,
    lock: false,
    calendarId: "",
    retention: 0,
  };
}
export type NativeLink = {
  verifiedAt?: string;
  externalId: string;
  calendarId: string;
  fingerprint: string;
  externalStamp: string;
};
export type Book = {
  embeddingRev?: Record<string, number>;
  historySync?: Record<string, { rev: number; value: string }>;
  preferenceConflict?: Partial<Preferences>;
  items: Item[];
  messages: Message[];
  thread: string;
  prefs: Preferences;
  rev: Record<string, number>;
  dirty: Record<string, boolean>;
  native: Record<string, NativeLink>;
  calendarIssue?: string;
  notificationIssue?: string;
  alarms: Record<string, string>;
  conflicts: Record<string, Item>;
  applied: string[];
};
export function blank(id: string): Book {
  return {
    items: [],
    messages: [],
    thread: id,
    prefs: defaults(),
    rev: {},
    dirty: {},
    native: {},
    alarms: {},
    conflicts: {},
    applied: [],
  };
}
export function fold(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
export function secret(s: string) {
  return (
    /\b(passwords?|passphrases?|recovery (code|phrase)s?|seed phrase|private key|api[ _-]?key|access token|mot de passe|contrase[nñ]a|clave privada|code de r[eé]cup[eé]ration|c[oó]digo de recuperaci[oó]n|one.time (code|password)|secret key|PIN (code|is))\b/i.test(
      s,
    ) ||
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(sk-[a-zA-Z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{12,}|AKIA[A-Z0-9]{16}|eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.)/.test(
      s,
    )
  );
}
export function allowedText(s: string) {
  return Boolean(s.trim()) && s.length <= 12000 && !secret(s);
}
export function localDay(iso: string, zone: string) {
  return Temporal.Instant.from(iso)
    .toZonedDateTimeISO(zone)
    .toPlainDate()
    .toString();
}
export function wall(day: string, time: string, zone: string) {
  return Temporal.PlainDate.from(day)
    .toPlainDateTime(Temporal.PlainTime.from(time))
    .toZonedDateTime(zone, { disambiguation: "compatible" })
    .toInstant()
    .toString();
}
export function amountMinor(amount: string, currency: string) {
  const digits =
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2;
  const m = amount.replace(",", ".").match(/^(\d+)(?:\.(\d+))?$/);
  if (!m || (m[2]?.length ?? 0) > digits)
    throw Error("Invalid currency precision");
  const v =
    Number(m[1]) * 10 ** digits + Number((m[2] || "").padEnd(digits, "0"));
  if (!Number.isSafeInteger(v) || v > 1e12) throw Error("Amount out of range");
  return v;
}
export function moneyLabel(m: NonNullable<Data["money"]>, lang = "en") {
  const fmt = new Intl.NumberFormat(lang, {
    style: "currency",
    currency: m.currency,
  });
  return fmt.format(
    m.minor / 10 ** (fmt.resolvedOptions().maximumFractionDigits ?? 2),
  );
}
export function totals(items: Item[]) {
  const totals: Record<string, number> = {};
  for (const i of items) {
    const m = i.data.money;
    if (i.status !== "deleted" && m)
      totals[m.kind + " " + m.currency] =
        (totals[m.kind + " " + m.currency] || 0) + m.minor;
  }
  return totals;
}
export function put(b: Book, r: Item) {
  recordSchema.parse(r);
  if (secret(JSON.stringify(r)))
    throw Error("Use your password manager for secrets.");
  const i = b.items.findIndex((x) => x.id === r.id);
  if (i < 0) b.items.unshift(r);
  else b.items[i] = r;
  b.dirty[r.id] = true;
}
export function search(items: Item[], q: string, includeArchived = false) {
  const terms = fold(q).split(/\W+/).filter(Boolean);
  return items
    .filter(
      (i) =>
        i.status !== "deleted" && (includeArchived || i.status !== "archived"),
    )
    .map((i) => ({
      i,
      score: terms.reduce(
        (n, t) =>
          n +
          (fold(i.title).includes(t)
            ? 3
            : fold(JSON.stringify(i.data)).includes(t)
              ? 1
              : 0),
        0,
      ),
    }))
    .filter((x) => !terms.length || x.score > 0)
    .sort((a, b) => b.score - a.score || b.i.updated.localeCompare(a.i.updated))
    .map((x) => x.i);
}
export function occurrences(r: Item, from: string, to: string) {
  const { starts, repeat, zone = "UTC", interval = 1, until } = r.data;
  if (!starts || ["archived", "deleted"].includes(r.status)) return [];
  const start = Temporal.Instant.from(starts).toZonedDateTimeISO(zone),
    lo = Temporal.Instant.from(from),
    hi = Temporal.Instant.from(to);
  const unit = repeat
    ? (
        {
          daily: "days",
          weekly: "weeks",
          monthly: "months",
          yearly: "years",
        } as const
      )[repeat]
    : null;
  const elapsed = unit
    ? start.until(lo.toZonedDateTimeISO(zone), { largestUnit: unit })[unit]
    : 0;
  const duration = r.data.ends
    ? Date.parse(r.data.ends) - Date.parse(starts)
    : (r.data.duration || 30) * 60000;
  let n = unit
    ? Math.max(
        0,
        Math.floor(elapsed / interval) - Math.ceil(duration / 86400000) - 1,
      )
    : 0;
  const out: { item: Item; start: string; end: string }[] = [];
  for (let k = 0; k < 1500; k++, n++) {
    const t = unit ? start.add({ [unit]: n * interval }) : start;
    const ms = t.epochMilliseconds;
    if (ms >= hi.epochMilliseconds || (until && ms > Date.parse(until))) break;
    const end = r.data.allDay
      ? t.add({ days: Math.max(1, Math.round(duration / 86400000)) })
          .epochMilliseconds
      : ms + duration;
    if (end > lo.epochMilliseconds)
      out.push({
        item: r,
        start: t.toInstant().toString(),
        end: new Date(end).toISOString(),
      });
    if (!unit) break;
  }
  return out;
}
export function conflicts(
  items: Item[],
  start: string,
  end: string,
  except?: string,
) {
  return items.filter(
    (i) =>
      i.category === "event" &&
      !i.data.timePending &&
      !i.data.deadline &&
      i.id !== except &&
      occurrences(i, start, end).length > 0,
  );
}
export function execute(
  b: Book,
  actions: Action[],
  now: string,
  newId: () => string,
  confirmed = false,
) {
  const draft = JSON.parse(JSON.stringify(b)) as Book;
  const changes: Change[] = [];
  const refs: string[] = [];
  for (const a of actions) {
    actionSchema.parse(a);
    if (secret(JSON.stringify(a))) throw Error("Use your password manager.");
    if (draft.applied.includes(a.id)) continue;
    if ((a.confirm || a.type === "archive" || a.confidence < 0.8) && !confirmed)
      throw Error("Review this change first.");
    if ((a.type === "create") !== (a.target === null))
      throw Error("Invalid action target.");
    const old = draft.items.find(
      (i) => i.id === a.target && i.status !== "deleted",
    );
    if (a.type !== "create" && (!old || old.category !== a.category))
      throw Error("The selected item changed. Open it again.");
    if (a.expectedUpdated && old?.updated !== a.expectedUpdated)
      throw Error(
        "The item changed after this proposal. Review its current details.",
      );
    if (a.type === "create") {
      const same = draft.items.find(
        (i) =>
          i.status === "active" &&
          i.category === a.category &&
          fold(i.title) === fold(a.title) &&
          i.data.starts === a.data.starts &&
          i.data.list === a.data.list &&
          JSON.stringify(i.data.money) === JSON.stringify(a.data.money) &&
          i.data.body === a.data.body,
      );
      if (same) {
        refs.push(same.id);
        draft.applied.push(a.id);
        continue;
      }
    }
    const rec: Item = old
      ? {
          ...old,
          title: a.title,
          data: { ...old.data, ...a.data },
          updated: now,
        }
      : {
          id: newId(),
          category: a.category,
          title: a.title,
          favorite: false,
          data: a.data,
          status: "active",
          created: now,
          updated: now,
          source: a.source,
        };
    if (a.type === "complete") {
      if (old?.category === "habit") {
        const occurrences = old.data.completions || [];
        const day = now.slice(0, 10);
        rec.status = "active";
        rec.data = {
          ...rec.data,
          completedAt: now,
          completions: occurrences.some((value) => value.slice(0, 10) === day)
            ? occurrences
            : [...occurrences, now].slice(-5000),
        };
      } else {
        rec.status = "done";
        rec.data = {
          ...rec.data,
          completedAt: now,
          completionHistory: [...(old?.data.completionHistory || []), now].slice(-5000),
          ...(old?.category === "shopping" ? { logs: [...(old.data.logs || []), now] } : {}),
        };
      }
    }
    if (a.type === "check" && old?.category === "habit") {
      const habit = old.data.habit;
      const zone = old.data.zone || a.data.zone || draft.prefs.zone || "UTC";
      const day = localDay(now, zone);
      const plain = Temporal.PlainDate.from(day);
      const period = String(plain.yearOfWeek).padStart(4, "0") + "-W" + String(plain.weekOfYear).padStart(2, "0");
      if (!habit || ["completion", "sessions"].includes(habit.measurement)) {
        const occurrences = [...(old.data.completions || [])];
        const alreadyToday = occurrences.some((value) => localDay(value, zone) === day);
        if (!alreadyToday) occurrences.push(now);
        rec.status = "active";
        rec.data = { ...rec.data, completions: occurrences.slice(-5000), completedAt: now };
      } else {
        const value = Number(a.data.quantity ?? a.data.progress);
        if (!Number.isFinite(value) || value < 0) throw Error("A measurable habit update needs a valid amount.");
        const logs = [...(old.data.habitLogs || [])];
        const existing = logs.findIndex((entry) => localDay(entry.at, zone) === day);
        const entry = { at: now, period, value, ...(habit.unit ? { unit: habit.unit } : {}) };
        if (existing >= 0) logs[existing] = entry;
        else logs.push(entry);
        rec.status = "active";
        rec.data = { ...rec.data, habitLogs: logs.slice(-5000) };
      }
    }
    if (a.type === "archive") rec.status = "archived";
    if (a.type === "restore") { rec.status = "active"; delete rec.data.completedAt; }
    if (
      a.type === "complete" &&
      rec.data.dependencies?.some(
        (dep) => !draft.items.some((i) => i.id === dep && i.status === "done"),
      )
    )
      throw Error("Complete the dependencies first.");
    if (
      rec.data.links?.some(
        (id) => !draft.items.some((i) => i.id === id && i.status !== "deleted"),
      )
    )
      throw Error("A linked item is unavailable.");
    if (
      rec.category === "event" &&
      !rec.data.deadline &&
      !rec.data.timePending &&
      rec.data.starts &&
      (a.type === "create" || a.type === "reschedule" || a.data.starts) &&
      conflicts(
        draft.items,
        rec.data.starts,
        rec.data.ends ||
          new Date(Date.parse(rec.data.starts) + 1800000).toISOString(),
        rec.id,
      ).length &&
      !confirmed
    )
      throw Error("This time overlaps another event. Review before saving.");
    if (a.type === "create") {
      const associations = new Set(rec.data.links || []),
        hay = fold(" " + (rec.data.original || rec.title) + " ");
      for (const kind of ["project", "contact", "travel"] as const) {
        const candidates = draft.items.filter(
          (i) =>
            i.category === kind &&
            i.status === "active" &&
            i.title.length >= 4 &&
            hay.includes(" " + fold(i.title) + " "),
        );
        if (candidates.length === 1) associations.add(candidates[0].id);
      }
      if (a.category === "reminder") {
        const siblings = changes.filter(
          (c) => c.after.category === "event" && c.after.source === a.source,
        );
        if (siblings.length === 1) associations.add(siblings[0].id);
      }
      if (associations.size)
        rec.data = { ...rec.data, links: [...associations] };
    }
    put(draft, rec);
    changes.push({ id: rec.id, before: old || null, after: rec });
    refs.push(rec.id);
    draft.applied.push(a.id);
  }
  Object.assign(b, draft);
  return { changes, refs };
}
export function undo(b: Book, changes: Change[], now: string) {
  for (const c of changes) {
    if (
      !sameRecord(
        b.items.find((i) => i.id === c.id),
        c.after,
      )
    )
      throw Error("This item was edited later. Review it before undoing.");
  }
  for (const c of [...changes].reverse()) {
    put(
      b,
      c.before
        ? { ...c.before, updated: now }
        : { ...c.after, status: "deleted", updated: now },
    );
  }
}

export function sameRecord(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  const x = a as Record<string, unknown>,
    y = b as Record<string, unknown>;
  const keys = Object.keys(x).filter((k) => x[k] !== undefined);
  return (
    keys.length === Object.keys(y).filter((k) => y[k] !== undefined).length &&
    keys.every((k) => sameRecord(x[k], y[k]))
  );
}
