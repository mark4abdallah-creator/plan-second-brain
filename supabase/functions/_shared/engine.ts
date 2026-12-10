import { Temporal } from "@js-temporal/polyfill";
import {
  amountMinor,
  conflicts,
  fold,
  labels,
  localDay,
  moneyLabel,
  search,
  secret,
  wall,
  undo,
  type Action,
  type Book,
  type Category,
  type Data,
  type Item,
  type Preferences,
} from "./domain.ts";

export type Interpretation = {
  actions: Action[];
  refs: string[];
  text: string;
  pending?: boolean;
  clarifying?: boolean;
};
type Context = { now: string; id: () => string; source: string };
const weekdays = [
  ["monday", "lundi", "lunes"],
  ["tuesday", "mardi", "martes"],
  ["wednesday", "mercredi", "miercoles"],
  ["thursday", "jeudi", "jueves"],
  ["friday", "vendredi", "viernes"],
  ["saturday", "samedi", "sabado"],
  ["sunday", "dimanche", "domingo"],
];
const timePattern =
  /\b(\d{1,2})(?::(\d{2})(?:\s*([ap]m))?|h(\d{0,2})|\s*([ap]m))\b/i;
export function dates(
  text: string,
  p: Preferences,
  now: string,
  inherited?: string,
): Data {
  const s = fold(text),
    today = Temporal.Instant.from(now).toZonedDateTimeISO(p.zone).toPlainDate();
  let day = today,
    matched = false;
  const exact = s.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (exact) {
    day = Temporal.PlainDate.from(exact[0]);
    matched = true;
  } else if (/\b(tomorrow|demain|manana)\b/.test(s)) {
    day = today.add({ days: 1 });
    matched = true;
  } else if (/today|aujourd.hui|\bhoy\b/.test(s)) {
    matched = true;
  } else {
    const w = weekdays.findIndex((ws) => ws.some((d) => s.includes(d)));
    if (w >= 0) {
      day = today.add({ days: (w + 1 - today.dayOfWeek + 7) % 7 || 7 });
      matched = true;
    } else if (inherited) {
      day = Temporal.PlainDate.from(inherited);
      matched = true;
    }
  }
  const m = s.match(timePattern) || s.match(/\b(?:at|a las|a) (\d{1,2})\b/);
  const morning = /morning|matin|por la manana/.test(s),
    repeat: Data["repeat"] = /every day|daily|chaque jour|cada dia/.test(s)
      ? "daily"
      : /every week|weekly|chaque semaine|cada semana|every (mon|tue|wed|thu|fri|sat|sun)/.test(
            s,
          )
        ? "weekly"
        : /monthly|every month|chaque mois|cada mes/.test(s)
          ? "monthly"
          : /yearly|annually|cada ano|chaque an/.test(s)
            ? "yearly"
            : undefined;
  if (!matched && !m && !morning && !repeat) return {};
  let time = p.morning;
  if (m) {
    let h = Number(m[1]);
    const period = m[3] || m[5];
    if (period) h = (h % 12) + (period === "pm" ? 12 : 0);
    time = String(h).padStart(2, "0") + ":" + (m[2] || m[4] || "00");
  }
  const starts = wall(day.toString(), time, p.zone);
  return {
    starts,
    zone: p.zone,
    ...(repeat ? { repeat } : {}),
    ...(!m && !morning ? { allDay: true } : {}),
  };
}
export function groceryGroup(s: string) {
  const n = fold(s).replace(/œ/g, "oe");
  if (
    /\b(milk|eggs?|cheese|yog[hu]*rt|butter|lait|oeufs?|leche|huevos?|fromage|queso)\b/.test(
      n,
    )
  )
    return "Dairy & eggs";
  if (/apple|banana|tomato|lettuce|orange|pomme|manzana|fruit/.test(n))
    return "Produce";
  if (/beef|fish|chicken|meat|poulet|pollo/.test(n)) return "Meat & fish";
  if (/\b(soap|toilet paper|detergent|shampoo|savon|jabon)\b/.test(n))
    return "Household";
  return "Pantry & other";
}
const football = /\b(football|soccer|foot|futbol|crampons|cleats)\b/;
export function shoppingDestination(
  name: string,
  prefs: Pick<Preferences, "shoppingRules">,
) {
  const n = fold(name).replace(/œ/g, "oe");
  const rule = prefs.shoppingRules?.find((r) => {
    const term = fold(r.match);
    return (
      n.includes(term) ||
      (football.test(term) &&
        /equipment|gear|kit|materiel|equip/.test(term) &&
        football.test(n))
    );
  });
  const sports =
    football.test(n) ||
    /\b(tennis|hockey|basketball|running shoes|shin pads|trainers|sneakers|gym shoes)\b/.test(n);
  const group = sports ? "Sports" : groceryGroup(n);
  const grocery =
    !sports &&
    (group !== "Pantry & other" ||
      /\b(bread|rice|pasta|beans|flour|sugar|coffee|tea|oats|salt|water|pain|riz|pates|cafe|pan|arroz|harina)\b/.test(n));
  const electronics = /\b(phone|mobile|charger|cable|headphones?|earbuds|laptop|computer|tablet|keyboard|mouse|screen|electronics?)\b/.test(n);
  const gifts = /\b(gift|present|birthday present|birthday gift|for my (sister|brother|mother|father|friend|partner|mum|dad))\b/.test(n);
  const clothing = /\b(shirt|trousers|jeans|jacket|coat|dress|shoes|boots|socks|clothing|clothes)\b/.test(n);
  const household = /\b(soap|toilet paper|detergent|shampoo|cleaner|cleaning|batteries|light bulb|towel|household)\b/.test(n);
  return {
    list: rule?.list || (grocery ? "Groceries" : sports || clothing ? "Clothing and Sports" : electronics ? "Electronics" : gifts ? "Gifts" : household ? "Home & Household" : "Shopping"),
    group: grocery || sports ? group : "General",
  };
}
const titleCase = (s: string) =>
  s
    .trim()
    .replace(/^[a-zà-ÿ]/, (c) => c.toUpperCase())
    .replace(/[.!;,]+$/, "");
function action(
  c: Context,
  category: Category,
  title: string,
  data: Data = {},
  type: Action["type"] = "create",
  target: string | null = null,
): Action {
  return {
    id: c.id(),
    type,
    category,
    target,
    title: titleCase(title).slice(0, 240),
    data,
    confidence: 1,
    confirm: false,
    source: c.source,
  };
}
function result(
  text: string,
  actions: Action[] = [],
  refs: string[] = [],
): Interpretation {
  return { text, actions, refs };
}
const stop = new Set(
  "what did do i need to the is are where when my in le la les de ma mon que ou est que el mi los las donde esta un una des me who which have for find previously put stored last month have was were next at saved".split(
    " ",
  ),
);
function query(b: Book, text: string, c: Context) {
  const s = fold(text);
  if (!b.prefs.memory)
    return result("Personal memory is switched off in Settings.");
  let items = b.items.filter((i) => i.status !== "deleted");
  const now = Temporal.Instant.from(c.now).toZonedDateTimeISO(b.prefs.zone);
  if (/last month|mois dernier|mes pasado/.test(s)) {
    const month = now
      .subtract({ months: 1 })
      .toPlainDate()
      .toPlainYearMonth()
      .toString();
    items = items.filter((i) =>
      localDay(
        i.category === "finance" ? i.data.starts || i.created : i.created,
        b.prefs.zone,
      ).startsWith(month),
    );
  }
  if (/buy|grocer|shopping|acheter|courses|comprar/.test(s))
    items = items.filter((i) => i.category === "shopping");
  else if (/subscription|abonnement|suscrip/.test(s))
    items = items.filter((i) => i.data.money?.kind === "subscription");
  else if (/owe|doit|debe/.test(s))
    items = items.filter((i) => i.data.money?.kind === "lent");
  else if (/idea|idee/.test(s))
    items = items.filter((i) => i.category === "idea");
  else if (/unfinished|responsibil|remaining tasks/.test(s))
    items = items.filter((i) => i.category === "task");
  else if (/spend|spent|expense|depens|gasto/.test(s)) {
    const sums: Record<string, number> = {};
    items = items.filter((i) => i.data.money?.kind === "expense");
    for (const i of items) {
      const m = i.data.money!;
      sums[m.currency] = (sums[m.currency] || 0) + m.minor;
    }
    return result(
      Object.entries(sums)
        .map(([currency, minor]) =>
          moneyLabel(
            { kind: "expense", group: "", minor, currency },
            b.prefs.language,
          ),
        )
        .join(" · ") || "No matching expenses.",
      [],
      items.map((i) => i.id),
    );
  } else {
    const terms = s
      .split(/[^\p{L}\p{N}]+/u)
      .filter((t) => t.length > 1 && !stop.has(t));
    items = search(items, terms.join(" "));
    if (!terms.length) items = [];
  }
  if (/next|prochain|proxim/.test(s))
    items = items
      .filter(
        (i) => i.data.starts && Date.parse(i.data.starts) >= Date.parse(c.now),
      )
      .sort((a, b) => a.data.starts!.localeCompare(b.data.starts!))
      .slice(0, 1);
  return result(
    items.length
      ? items.length === 1 && items[0].category === "shopping"
        ? items[0].title + " is in " + (items[0].data.list || "Shopping") + "."
        : "From your saved items"
      : "I couldn’t find a matching saved item.",
    [],
    items.slice(0, 30).map((i) => i.id),
  );
}
export function planWeek(
  b: Book,
  c: Context,
  exercise = false,
  offsetMinutes = 0,
) {
  const p = b.prefs,
    now = Temporal.Instant.from(c.now).toZonedDateTimeISO(p.zone);
  const tasks = b.items
    .filter(
      (i) =>
        i.category === "task" &&
        i.status === "active" &&
        !b.items.some(
          (e) =>
            e.category === "event" &&
            e.status === "active" &&
            e.data.links?.includes(i.id) &&
            e.data.starts &&
            Date.parse(e.data.starts) >= Date.parse(c.now),
        ) &&
        !(i.data.dependencies || []).some(
          (d) => !b.items.some((x) => x.id === d && x.status === "done"),
        ),
    )
    .sort(
      (a, b) =>
        ({ high: 0, normal: 1, low: 2 })[a.data.priority || "normal"] -
          { high: 0, normal: 1, low: 2 }[b.data.priority || "normal"] ||
        (a.data.starts || "z").localeCompare(b.data.starts || "z"),
    );
  const work = exercise
    ? Array.from(
        { length: 3 },
        () =>
          ({ title: "Gym", data: { duration: 45 } }) as Pick<
            Item,
            "title" | "data"
          >,
      )
    : tasks;
  const blocks: Action[] = [],
    occupied = [...b.items];
  let firstDay = 0;
  for (const t of work.slice(0, 30)) {
    let found = false;
    for (let d = firstDay; d < 7 && !found; d++) {
      const day = now.toPlainDate().add({ days: d });
      for (
        let minute = p.workStart * 60 + offsetMinutes;
        minute + (t.data.duration || 30) <= p.workEnd * 60;
        minute += 15
      ) {
        const h = Math.floor(minute / 60);
        if (
          p.sleepStart > p.sleepEnd
            ? h >= p.sleepStart || h < p.sleepEnd
            : h >= p.sleepStart && h < p.sleepEnd
        )
          continue;
        const start = wall(
            day.toString(),
            String(h).padStart(2, "0") +
              ":" +
              String(minute % 60).padStart(2, "0"),
            p.zone,
          ),
          ms = Date.parse(start),
          end = new Date(ms + (t.data.duration || 30) * 60000).toISOString();
        if (
          ms <= Date.parse(c.now) ||
          (t.data.starts && Date.parse(end) > Date.parse(t.data.starts)) ||
          conflicts(
            occupied,
            new Date(ms - p.buffer * 60000).toISOString(),
            new Date(Date.parse(end) + p.buffer * 60000).toISOString(),
          ).length
        )
          continue;
        const a = action(c, "event", t.title, {
          starts: start,
          ends: end,
          zone: p.zone,
          ...("id" in t ? { links: [String(t.id)] } : {}),
        });
        a.confirm = true;
        blocks.push(a);
        occupied.push({
          category: "event",
          id: a.id,
          status: "active",
          data: a.data,
        } as Item);
        found = true;
        if (exercise) firstDay = d + 1;
        break;
      }
    }
  }
  return result(
    blocks.length
      ? "Proposed times · review before adding"
      : work.length
        ? "No free time fits these constraints."
        : "Add a task with an estimated duration to plan your week.",
    blocks,
  );
}
const patterns: [Category, RegExp][] = [
  [
    "reminder",
    /^(?:remi(?:nd|d)(?:er)? me(?: to)?|remind me|reminder|rappelle.moi(?: de)?|rappel|recu[eé]rdame|recordatorio)\s*[: ]*/i,
  ],
  [
    "event",
    /^(?:meeting|meet\b|appointment|dentist|calendar event|event|rendez.vous|r[eé]union|cita|reuni[oó]n)\b/i,
  ],
  [
    "task",
    /^(?:add (?:a )?task|task|todo|to.do|i need to|i have to|t[aâ]che|je dois|tarea|tengo que|debo)\s*[: ]*/i,
  ],
  [
    "note",
    /^(?:note|remember(?: that)?|save a note|souviens.toi|nota|recuerda que)\s*[: ]*/i,
  ],
  [
    "idea",
    /^(?:(?:i(?: have|.ve got) (?:an? )?idea|j.ai une id[eé]e|tengo una idea)(?: for| about| pour| para| de)?|idea|id[eé]e)\b\s*[: ]*/i,
  ],
  ["project", /^(?:project|projet|proyecto)\s*[: ]*/i],
  ["habit", /^(?:habit|habitude|h[aá]bito)\s*[: ]*/i],
  ["inventory", /^(?:inventory|belonging|objet|objeto)\s*[: ]*/i],
  ["journal", /^(?:journal|diary|diario)\s*[: ]*/i],
  ["goal", /^(?:goal|objectif|meta)\s*[: ]*/i],
  ["contact", /^contact\s*[: ]*/i],
  ["travel", /^(trip|travel|voyage|viaje)\s*[: ]*/i],
  ["wishlist", /^wishlist\s*[: ]*/i],
  ["entertainment", /^(restaurant|movie|book recommendation|film)\b/i],
  ["document", /^(document|documento)\s*[: ]*/i],
  ["date", /^(birthday|anniversary|anniversaire|cumplea[nñ]os)\b/i],
  ["health", /^(health note|medication reminder|sant[eé]|salud)\s*[: ]*/i],
  ["home", /^(maintenance|repair|household)\s*[: ]*/i],
];
function assignmentDeadline(chunk: string, prefs: Preferences, c: Context) {
  const clean = chunk
    .trim()
    .replace(
      /^(?:(?:please )?(?:put|add)(?: (?:it|this))? (?:in|on|to) (?:my |the )?calendar[:,]?\s*)/i,
      "",
    )
    .replace(/^(?:i (?:have|need) to |please )/i, "");
  const match = clean.match(
    /^(.+?)\s+(?:(before|due(?: on| by)?|for|by|on|pour|para|le|el)\s+)?((?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|today|tomorrow|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|demain|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|ma[nñ]ana|\d{4}-\d{2}-\d{2})(?:\s+(?:at |à |a las )?(?:\d{1,2}:\d{2}(?:\s*[ap]m)?|\d{1,2}\s*[ap]m|\d{1,2}h\d{2}|\d{1,2}))?)[.!]?$/i,
  );
  if (
    !match ||
    !/\b(assignment|assignment submission|homework|coursework|essay|devoir|tarea)\b/i.test(
      match[1],
    ) ||
    /\b(no|not|don.t|cancel|delete|move|reschedule|instead|maybe|if|and|or|how|why|every|weekly|repeat|skip|remove|ignore|never)\b/i.test(
      match[1],
    )
  )
    return;
  const title = match[1].replace(/^(?:my|the|an?|mon|ma|mi)\s+/i, "");
  if (title.split(/\s+/).length > 10 || /[?;,]/.test(title)) return;
  const data = dates(match[3], prefs, c.now);
  if (!data.starts) return;
  if (data.allDay) {
    let day = Temporal.PlainDate.from(localDay(data.starts, prefs.zone));
    if (match[2]?.toLowerCase() === "before") day = day.subtract({ days: 1 });
    data.starts = wall(day.toString(), "00:00", prefs.zone);
    data.ends = wall(day.add({ days: 1 }).toString(), "00:00", prefs.zone);
  } else {
    data.ends = new Date(Date.parse(data.starts) + 60000).toISOString();
  }
  return action(c, "event", title, {
    ...data,
    deadline: true,
    original: chunk,
  });
}

export function interpret(b: Book, text: string, c: Context): Interpretation {
  if (secret(text))
    return result("Open your device password manager to store secrets.");
  const followup = contextual(b, text, c);
  if (followup) return followup;
  const s = fold(text.trim());
  if (
    /^(organise|organize|plan|organiser|organiza).*(week|semaine|semana)|find .*times?.*(gym|exercise)/.test(
      s,
    )
  )
    return planWeek(b, c, /gym|exercise/.test(s));
  if (
    /^(what|when|where|who|which|how much|find|search|ou |quand|qui |quels?|que |cuando|donde|quien|cuanto)|\?$/.test(
      s,
    )
  )
    return query(b, text, c);
  const bulk = s.match(
    /^(?:delete|archive) all (?:my )?(financial records|expenses|shopping items|tasks|notes|reminders)$/,
  );
  if (bulk) {
    const cat = (
      {
        "financial records": "finance",
        expenses: "finance",
        "shopping items": "shopping",
        tasks: "task",
        notes: "note",
        reminders: "reminder",
      } as const
    )[bulk[1] as "tasks"];
    const targets = b.items.filter(
      (i) =>
        i.category === cat &&
        i.status === "active" &&
        (bulk[1] !== "expenses" || i.data.money?.kind === "expense"),
    );
    if (targets.length > 30)
      return result("Select up to 30 items at a time in My Life.");
    return result(
      "Review the " + targets.length + " items to archive.",
      targets.map((i) => ({
        ...action(c, cat, i.title, {}, "archive", i.id),
        expectedUpdated: i.updated,
        confirm: true,
      })),
    );
  }
  const checklist = text.match(
    /^(add|remove) (.+?) (?:to|from) (?:the |my )?(.+?) checklist$/i,
  );
  if (checklist) {
    const targets = b.items.filter(
      (i) =>
        i.status === "active" && fold(i.title).includes(fold(checklist[3])),
    );
    if (targets.length !== 1)
      return result(
        "Which checklist did you mean?",
        [],
        targets.map((i) => i.id),
      );
    const i = targets[0],
      checks = i.data.checks || [],
      name = checklist[2].trim();
    const remove = fold(checklist[1]) === "remove";
    const next = remove
      ? checks.filter((q) => fold(q.title) !== fold(name))
      : checks.some((q) => fold(q.title) === fold(name))
        ? checks
        : [...checks, { title: name, done: false }];
    return result("", [
      {
        ...action(c, i.category, i.title, { checks: next }, "check", i.id),
        expectedUpdated: i.updated,
        confirm: remove,
      },
    ]);
  }
  const link = text.match(/^link (.+?) (?:to|with) (.+)$/i);
  if (link) {
    const match = (s: string) =>
      b.items.filter((i) => i.status === "active" && fold(i.title) === fold(s));
    const left = match(link[1]),
      right = match(link[2]);
    if (left.length !== 1 || right.length !== 1 || left[0].id === right[0].id)
      return result("Select two distinct saved items by their full titles.");
    return result("", [
      {
        ...action(
          c,
          left[0].category,
          left[0].title,
          { links: [...new Set([...(left[0].data.links || []), right[0].id])] },
          "link",
          left[0].id,
        ),
        expectedUpdated: left[0].updated,
      },
    ]);
  }
  const dated = assignmentDeadline(text, b.prefs, c);
  if (dated) return result("", [dated]);
  const rename = text.match(
    /^(?:rename|update|change|renomme|renombra)\s+(?:task |my )?(.+?)\s+(?:to|en|a)\s+(.+)$/i,
  );
  const change = text.match(
    /^(complete|finish|cancel|delete|archive|move|reschedule|termine|annule|completa|cancela)\s+(?:my |the )?(.+)$/i,
  );
  if (rename || change) {
    const mode = rename
      ? "update"
      : /^(complete|finish|termine|completa)/i.test(change![1])
        ? "complete"
        : /^(move|reschedule)/i.test(change![1])
          ? "reschedule"
          : "archive";
    const parts = (rename ? rename[1] : change![2]).split(/\s+to\s+/i);
    const words = fold(parts[0]).replace(/^(task|reminder|event)\s+/, "");
    if (/\b(all|every|tous|todos)\b/.test(words))
      return result("Select the individual items to review in My Life.");
    const matches = b.items.filter(
      (i) => i.status === "active" && fold(i.title).includes(words),
    );
    if (matches.length !== 1)
      return result(
        matches.length
          ? "Which saved item did you mean?"
          : "I couldn’t find that item.",
        [],
        matches.map((i) => i.id),
      );
    const r = matches[0];
    let data: Data = {};
    if (mode === "reschedule") {
      data = dates(parts[1] || "", b.prefs, c.now);
      if (!data.starts)
        return result("What date and time should I use?", [], [r.id]);
      if (r.data.ends && r.data.starts)
        data.ends = new Date(
          Date.parse(data.starts) +
            Date.parse(r.data.ends) -
            Date.parse(r.data.starts),
        ).toISOString();
    }
    const a = action(
      c,
      r.category,
      rename ? rename[2] : r.title,
      data,
      mode,
      r.id,
    );
    a.confirm = mode === "archive";
    a.expectedUpdated = r.updated;
    return result("", [a]);
  }
  const chunks = text
    .trim()
    .split(
      /(?:\s*(?:[;\n]|,?\s+(?:and|et|y)\s+|,\s*)\s*)(?=(?:buy|acheter|ach[eè]te|comprar?|remind|rappelle|recu[eé]rdame|task\b|note\b|meeting\b|event\b|add a task)\b)/i,
    );
  const actions: Action[] = [];
  let inherited: string | undefined;
  for (const chunk of chunks) {
    const deadline = assignmentDeadline(chunk, b.prefs, c);
    if (deadline) {
      actions.push(deadline);
      inherited = localDay(deadline.data.starts!, b.prefs.zone);
      continue;
    }
    const shop = chunk.match(
      /^(?:(?:please )?(?:buy|pick up|purchase|get me|grab)|b[u]?yy|i need to buy|need to buy|groceries|shopping|acheter|ach[eè]te|comprar?|add to (?:my )?shopping list)\s*[: ]+(.+)/i,
    );
    if (shop) {
      for (const value of shop[1]
        .split(/\s+(?:and|et|y)\s+|,/i)
        .map((v) => v.trim())
        .filter(Boolean)) {
        const q = value.match(
          /^(\d+(?:[.,]\d+)?)\s+(?:(kg|g|l|ml|packs?)\s+)?(.+)/i,
        );
        const name = q ? q[3] : value;
        if (
          /[?;]/.test(name) ||
          /\b(?:then|maybe|unless|instead|meet|finish|don.t|not|remind|schedule|if|probably|maybe)\b/i.test(
            name,
          )
        )
          return { ...result("Pending organisation"), pending: true };
        actions.push(
          action(c, "shopping", name, {
            ...shoppingDestination(name, b.prefs),
            ...(q ? { quantity: q[1], ...(q[2] ? { unit: q[2] } : {}) } : {}),
          }),
        );
      }
      continue;
    }
    const expenseInput = chunk.replace(
      /^(?:i |j.ai )?(spent|paid|expense|income|bill|subscription|lent|borrowed|d[eé]pens[eé]|gast[eé])\b/i,
      (_s, w: string) => w.toLowerCase(),
    );
    const expense = expenseInput.match(
      /^(spent|paid|expense|income|bill|subscription|lent|borrowed|d[eé]pens[eé]|gast[eé])\s*[: ]*([$€£])?\s*(\d+(?:[.,]\d{1,3})?)\s*([A-Z]{3}|[$€£])?\s*(?:on |for |en |pour )?(.+)?$/,
    );
    if (expense) {
      const cur = expense[2] || expense[4];
      if (!cur) return result("Which currency should I use?");
      const currency =
        ({ $: "USD", "€": "EUR", "£": "GBP" } as Record<string, string>)[cur] ||
        cur;
      const kind = (
        ["income", "bill", "subscription", "lent", "borrowed"].includes(
          expense[1],
        )
          ? expense[1]
          : "expense"
      ) as NonNullable<Data["money"]>["kind"];
      actions.push(
        action(c, "finance", expense[5] || expense[1], {
          money: {
            minor: amountMinor(expense[3], currency),
            currency,
            kind,
            group: "General",
          },
          starts: c.now,
        }),
      );
      continue;
    }
    const location = chunk.match(
      /^(.+?)\s+(?:is|are|est|sont|est[aá]|est[aá]n)\s+(?:in|inside|dans|en)\s+(.+)$/i,
    );
    if (location) {
      actions.push(
        action(c, "inventory", location[1], {
          location: location[2],
          original: chunk,
        }),
      );
      continue;
    }
    const match = patterns.find(([, re]) => re.test(chunk));
    if (!match) {
      if (/^https?:\/\//i.test(chunk)) {
        actions.push(action(c, "note", chunk, { url: chunk }));
        continue;
      }
      return { ...result("Pending organisation"), pending: true };
    }
    const [cat, re] = match;
    const data: Data = { original: chunk };
    if (["event", "reminder", "task", "habit", "date"].includes(cat))
      Object.assign(
        data,
        dates(
          chunk,
          b.prefs,
          c.now,
          cat === "reminder" ? inherited : undefined,
        ),
      );
    if (
      cat === "event" &&
      data.starts &&
      data.allDay &&
      !/all.day|toute la journ[eé]e|todo el d[ií]a/i.test(chunk)
    )
      data.timePending = true;
    if (cat === "event" && data.starts) {
      inherited = localDay(data.starts, b.prefs.zone);
      data.ends = data.allDay
        ? wall(
            Temporal.PlainDate.from(inherited).add({ days: 1 }).toString(),
            "00:00",
            b.prefs.zone,
          )
        : new Date(Date.parse(data.starts) + 3600000).toISOString();
      if (data.allDay) data.starts = wall(inherited, "00:00", b.prefs.zone);
    }
    if (cat === "event") {
      data.calendarKind =
        /recruiter|interview|company|work|bureau|oficina/i.test(chunk)
          ? "Work"
          : /doctor|dentist|clinic|m[eé]decin|dentista/i.test(chunk)
            ? "Health"
            : /flight|hotel|train|vuelo/i.test(chunk)
              ? "Travel"
              : "Personal";
    }
    if (cat === "date") data.repeat = "yearly";
    let title = ["event", "entertainment", "date"].includes(cat)
      ? chunk
      : chunk.replace(re, "").trim();
    if (
      cat === "reminder" &&
      data.starts &&
      /morning|matin|manana/.test(fold(chunk))
    )
      data.allDay = false;
    if (!title) return result("What would you like to remember?");
    if (cat === "note" || cat === "journal") data.body = title;
    actions.push(action(c, cat, title, data));
  }
  return result("", actions);
}

/** These explicit controls operate on the conversation ledger, never a guessed record. */
export function conversationControl(
  b: Book,
  text: string,
  c: Context,
): Interpretation | undefined {
  const s = fold(text.trim());
  if (
    /^(undo (?:that|my last|the last)(?: correction| change| action)?|annule (?:la|cette) (?:correction|modification)|deshaz (?:esa|la) correccion)[.!]?$/i.test(
      s,
    )
  ) {
    const previous = [...b.messages]
      .reverse()
      .find(
        (m) =>
          m.thread === b.thread &&
          !m.undone &&
          m.changes?.length &&
          (!/correction|correccion/.test(s) || m.changes.some((v) => v.before)),
      );
    if (!previous?.changes)
      return result("There’s no matching change to undo in this conversation.");
    undo(b, previous.changes, c.now);
    previous.undone = true;
    return result(
      "Changes undone",
      [],
      previous.changes.filter((x) => x.before).map((x) => x.id),
    );
  }
  const always = text
    .trim()
    .match(
      /^(?:always (?:put|add|save)|mets toujours|pon siempre) (.{1,80}?) (?:in|on|dans|en) (.{1,80}?)[.!]?$/i,
    );
  if (always) {
    const rules = b.prefs.shoppingRules || [];
    const others = rules.filter((r) => fold(r.match) !== fold(always[1]));
    if (others.length >= 32)
      return result("Edit your shopping rules in Settings first.");
    b.prefs.shoppingRules = [{ match: always[1], list: always[2] }, ...others];
    return result(
      "Shopping preference saved: " +
        always[1] +
        " → " +
        always[2] +
        ". Edit it in Settings.",
    );
  }
}

export function conversationContext(b: Book, thread: string, at: string) {
  return [...b.messages]
    .filter(
      (m) =>
        m.thread === thread &&
        m.role === "assistant" &&
        !m.undone &&
        m.at <= at,
    )
    .sort((a, b) => a.at.localeCompare(b.at))
    .at(-1);
}

function contextual(
  b: Book,
  text: string,
  c: Context,
): Interpretation | undefined {
  const s = fold(text.trim());
  const previous = conversationContext(b, b.thread, c.now);
  const items = (previous?.refs || []).flatMap((id) =>
    b.items.filter((i) => i.id === id && i.status === "active"),
  );
  const names = items.filter(
    (i) =>
      fold(i.title)
        .split(/\s+/)
        .some((t) => t.length >= 3 && s.split(/[^\p{L}\p{N}]+/u).includes(t)) ||
      (i.data.list && s.includes(fold(i.data.list))),
  );
  const targets = names.length ? names : items;
  const ask = (rows: Item[]) => ({
    ...result(
      rows.length > 1
        ? "Which item did you mean — " +
            rows.map((i) => i.title).join(", ") +
            "?"
        : rows.length
          ? "What should I change about " + rows[0].title + "?"
          : "Which saved item should I change?",
      [],
      rows.map((i) => i.id),
    ),
    clarifying: true,
  });
  if (
    /^(that.s wrong|that is wrong|wrong|incorrect|ce n.est pas (?:bon|correct)|c.est faux|eso esta mal|esta mal)[.!]?$/i.test(
      s,
    )
  )
    return ask(items);
  if (/\b(plan|planifier|planear|planifica)\b.*\b(idea|idee)\b/.test(s)) {
    const ideas = targets.filter((i) => i.category === "idea");
    if (ideas.length !== 1)
      return result(
        "Which saved idea should we plan?",
        [],
        ideas.map((i) => i.id),
      );
    const idea = ideas[0];
    const titles = /business|entreprise|negocio/i.test(idea.title)
      ? [
          "Identify potential customers",
          "Outline a small pilot",
          "Estimate costs and set a price",
        ]
      : ["Define the outcome", "List what you need", "Try a first version"];
    const tasks = titles.map((t) => ({
      ...idea,
      category: "task" as const,
      title: t + " · " + idea.title,
      data: { duration: 30 },
    }));
    const proposed = planWeek(
      {
        ...b,
        items: [...b.items.filter((i) => i.category !== "task"), ...tasks],
      },
      c,
    );
    return {
      ...proposed,
      text: proposed.actions.length
        ? "Choose which steps to schedule."
        : proposed.text,
      refs: [idea.id],
    };
  }
  const move = text
    .trim()
    .match(
      /^(?:(?:wrong list|actually|mauvaise liste|lista equivocada)[,;:]?\s*)?(?:move|put|déplace|mets|mueve|pon)\s+(.+?)\s+(?:to|in|into|dans|vers|a|en)\s+(?:the )?(.{1,80}?)[.!]?$/i,
    );
  const shift = s.match(
    /^(?:actually|make (?:that|it)|change (?:that|it) to|en fait|plutot|mejor|en realidad)[,:]?\s+(.+?)(?:,?\s+(?:not|pas|no)\s+.+)?[.!]?$/,
  );
  if (move && targets.some((i) => i.category === "shopping")) {
    if (
      !names.length &&
      !/^(?:it|those|them|that|this|the last one|les|le|la|los|las|eso)$/i.test(
        move[1],
      )
    )
      return ask(items);
    const shopping = targets.filter((i) => i.category === "shopping");
    if (shopping.length !== 1) return ask(shopping);
    const i = shopping[0];
    return result("", [
      {
        ...action(c, i.category, i.title, { list: move[2] }, "update", i.id),
        expectedUpdated: i.updated,
      },
    ]);
  }
  if (shift && targets.some((i) => i.data.deadline)) {
    if (targets.length !== 1) return ask(targets);
    const i = targets[0],
      data = dates(shift[1], b.prefs, c.now);
    if (!data.starts) return ask(targets);
    const day = Temporal.PlainDate.from(localDay(data.starts, b.prefs.zone));
    if (data.allDay) {
      if (!i.data.allDay && i.data.starts) {
        const time = Temporal.Instant.from(i.data.starts)
          .toZonedDateTimeISO(b.prefs.zone)
          .toPlainTime()
          .toString();
        data.starts = wall(day.toString(), time, b.prefs.zone);
        data.allDay = false;
      } else {
        data.starts = wall(day.toString(), "00:00", b.prefs.zone);
        data.ends = wall(
          day.add({ days: 1 }).toString(),
          "00:00",
          b.prefs.zone,
        );
      }
    } else data.allDay = false;
    data.ends ??= new Date(Date.parse(data.starts) + 60000).toISOString();
    return result("", [
      {
        ...action(c, "event", i.title, data, "reschedule", i.id),
        expectedUpdated: i.updated,
      },
    ]);
  }
  if (previous?.clarifying && names.length) return ask(names);
}
