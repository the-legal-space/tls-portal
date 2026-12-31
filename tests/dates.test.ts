import { expect, test } from "vitest";
import { isRealDay } from "../src/lib/dates";

test("only days that exist count as a court date", () => {
  expect(isRealDay("2027-03-04")).toBe(true);
  expect(isRealDay("2028-02-29")).toBe(true);
  for (const bad of ["2027-02-29", "2027-02-31", "2027-13-01", "2027-3-4", "tomorrow", ""]) expect(isRealDay(bad)).toBe(false);
});
