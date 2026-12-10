import { shoppingDestination } from "./engine.ts";
import { blank, execute, type Action } from "./domain.ts";

function expect(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

Deno.test("shopping destinations separate unrelated purchase types", () => {
  const prefs = { shoppingRules: [] };
  expect(shoppingDestination("milk", prefs).list === "Groceries", "milk should go to Groceries");
  expect(shoppingDestination("eggs", prefs).list === "Groceries", "eggs should go to Groceries");
  expect(shoppingDestination("football boots", prefs).list === "Clothing and Sports", "football boots should go to Clothing and Sports");
  expect(shoppingDestination("running shoes", prefs).list === "Clothing and Sports", "running shoes should reuse Clothing and Sports");
  expect(shoppingDestination("phone charger", prefs).list === "Electronics", "phone charger should go to Electronics");
  expect(shoppingDestination("birthday present for my sister", prefs).list === "Gifts", "birthday present should go to Gifts");
});

Deno.test("completing a shopping item records history and restoration reactivates it", () => {
  const source = "00000000-0000-4000-8000-000000000001";
  const itemId = "00000000-0000-4000-8000-000000000002";
  const createId = "00000000-0000-4000-8000-000000000003";
  const completeId = "00000000-0000-4000-8000-000000000004";
  const restoreId = "00000000-0000-4000-8000-000000000005";
  const book = blank(source);
  const createdAt = "2026-12-10T10:00:00.000Z";
  const create: Action = {
    id: createId, type: "create", category: "shopping", target: null,
    title: "Football boots", data: { list: "Clothing and Sports" },
    confidence: 1, confirm: false, source,
  };
  execute(book, [create], createdAt, () => itemId);
  const complete: Action = {
    id: completeId, type: "complete", category: "shopping", target: itemId,
    title: "Football boots", data: {}, confidence: 1, confirm: false, source,
  };
  execute(book, [complete], "2026-12-11T10:00:00.000Z", () => itemId);
  expect(book.items[0].status === "done", "completed item should leave active status");
  expect(book.items[0].data.completedAt === "2026-12-11T10:00:00.000Z", "completion timestamp should be recorded");
  expect(book.items[0].data.completionHistory?.length === 1, "completion history should be retained");
  const restore: Action = {
    id: restoreId, type: "restore", category: "shopping", target: itemId,
    title: "Football boots", data: {}, confidence: 1, confirm: true, source,
  };
  execute(book, [restore], "2026-12-12T10:00:00.000Z", () => itemId, true);
  expect(book.items[0].status === "active", "restored item should be active");
  expect(book.items[0].data.completionHistory?.length === 1, "restoration should preserve history");
});

Deno.test("habit check-ins do not complete the underlying habit", () => {
  const source = "00000000-0000-4000-8000-000000000011";
  const itemId = "00000000-0000-4000-8000-000000000012";
  const book = blank(source);
  const create: Action = {
    id: "00000000-0000-4000-8000-000000000013", type: "create", category: "habit", target: null,
    title: "Read", data: { repeat: "daily" }, confidence: 1, confirm: false, source,
  };
  execute(book, [create], "2026-12-10T08:00:00.000Z", () => itemId);
  const complete: Action = {
    id: "00000000-0000-4000-8000-000000000014", type: "complete", category: "habit", target: itemId,
    title: "Read", data: {}, confidence: 1, confirm: false, source,
  };
  execute(book, [complete], "2026-12-10T20:00:00.000Z", () => itemId);
  expect(book.items[0].status === "active", "habit should remain active after check-in");
  expect(book.items[0].data.completions?.length === 1, "habit occurrence should be recorded");
});
