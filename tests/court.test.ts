import { expect, test } from "vitest";
import { courtDateWithout } from "../src/lib/court";

const a = { id: "a", createdAt: "2026-01-01", courtDate: "2026-02-01", courtBefore: "2026-01-15" };
const b = { id: "b", createdAt: "2026-01-02", courtDate: "2026-03-01", courtBefore: "2026-02-01" };
const words = { id: "w", createdAt: "2026-01-03" };

test("removing an update brings back the court date before it", () => {
  expect(courtDateWithout("b", [a, b, words], "2026-03-01")).toBe("2026-02-01");
  expect(courtDateWithout("a", [a], "2026-02-01")).toBe("2026-01-15");
  expect(courtDateWithout("a", [{ ...a, courtBefore: null }], "2026-02-01")).toBeNull();
});

test("a date set by a later update, or by nobody, is left alone", () => {
  expect(courtDateWithout("a", [a, b], "2026-03-01")).toBe("2026-03-01");
  expect(courtDateWithout("w", [a, words], "2026-02-01")).toBe("2026-02-01");
});

test("the date of an update that was already removed never comes back", () => {
  expect(courtDateWithout("b", [{ ...a, removedAt: "2026-01-04" }, b], "2026-03-01")).toBe("2026-01-15");
});

test("another update with the same date keeps it", () => {
  expect(courtDateWithout("b", [a, { ...words, courtDate: "2026-03-01", courtBefore: "2026-03-01" }, b], "2026-03-01")).toBe("2026-03-01");
});
