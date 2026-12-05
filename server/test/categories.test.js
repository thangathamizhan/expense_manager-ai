import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeExpenseCategory,
  TRANSPORT_SUBCATEGORIES
} from "../constants/categories.js";
import {
  buildFilterMatch,
  isFuelCategory
} from "../services/expenseQuestionService.js";

test("normalizes petrol and fuel aliases to Transport / Petrol", () => {
  assert.deepEqual(normalizeExpenseCategory("Petrol"), {
    category: "Transport",
    subcategory: "Petrol"
  });
  assert.deepEqual(normalizeExpenseCategory("Transport", "Fuel"), {
    category: "Transport",
    subcategory: "Petrol"
  });
});

test("preserves unrelated categories", () => {
  assert.deepEqual(normalizeExpenseCategory("Groceries"), {
    category: "Groceries",
    subcategory: ""
  });
});

test("recognizes petrol question classification filters", () => {
  const filters = {
    category: "Transport",
    subcategory: "Petrol",
    merchant: null,
    intent: "latest_transaction"
  };
  assert.equal(isFuelCategory(filters), true);
  const match = buildFilterMatch(filters);
  assert.ok(match.$and);
  assert.ok(match.$and[0].$or.some((condition) =>
    condition.category?.$regex === "^Transport$"
  ));
});

test("does not treat petrol as an merchant filter", () => {
  const match = buildFilterMatch({
    category: "Transport",
    subcategory: "Petrol",
    merchant: null,
    intent: "expense_list"
  });
  assert.equal(match.merchant, undefined);
});

test("includes known transport subcategories", () => {
  assert.ok(TRANSPORT_SUBCATEGORIES.includes("Taxi / Cab"));
  assert.ok(TRANSPORT_SUBCATEGORIES.includes("Petrol"));
  const match = buildFilterMatch({
    category: "Transport",
    subcategory: null,
    merchant: null,
    intent: "expense_list"
  });
  assert.match(match.category.$regex, /Transport/);
});
