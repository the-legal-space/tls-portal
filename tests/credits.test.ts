import { describe, expect, it } from "vitest";
import { creditBalance } from "../src/lib/credits";

const balance = (start: string, month: string, used: Record<string, number>) =>
  creditBalance(start, month, 200, (m) => used[m] ?? 0);

describe("credits", () => {
  it("gives a new firm one month of credits", () => {
    expect(balance("2026-12", "2026-12", { "2026-12": 5 })).toEqual({ used: 5, total: 200, rolledLeft: 0, newLeft: 195, extra: 0 });
  });
  it("rolls unused credits over to the next month, across a new year", () => {
    expect(balance("2026-12", "2027-01", { "2026-12": 50 })).toMatchObject({ total: 350, rolledLeft: 150, newLeft: 200 });
  });
  it("uses the oldest credits first", () => {
    expect(balance("2026-12", "2027-01", { "2026-12": 50, "2027-01": 160 })).toMatchObject({ rolledLeft: 0, newLeft: 190 });
  });
  it("expires credits after two months, so they never pile up", () => {
    expect(balance("2026-01", "2026-12", {})).toMatchObject({ total: 400, rolledLeft: 200, newLeft: 200 });
  });
  it("counts updates posted after the credits ran out, and does not charge them to next month", () => {
    const used = { "2026-11": 230 };
    expect(balance("2026-11", "2026-11", used)).toMatchObject({ rolledLeft: 0, newLeft: 0, extra: 30 });
    expect(balance("2026-11", "2026-12", used)).toMatchObject({ total: 200, rolledLeft: 0, newLeft: 200 });
  });
});
