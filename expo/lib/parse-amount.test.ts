import { expect, test } from "bun:test";

import { parseAmount } from "./parse-amount";

test("reads amounts the way people type them", () => {
  expect(parseAmount("450 kcal")).toBe(450);
  expect(parseAmount(" 30g ")).toBe(30);
  expect(parseAmount("12,5")).toBe(13);
});

test("refuses text without a number", () => {
  expect(parseAmount("")).toBeNull();
  expect(parseAmount("lots")).toBeNull();
});
