import { describe, expect, it } from "vitest";
import { creditsLeft, lotsFrom, planDates, planStanding, postProblem, type Payment } from "../src/lib/credits";
import { addMonthsToDay } from "../src/lib/dates";

let n = 0;
const plan = (startsOn: string, months = 1, credits = 200): Payment => ({
  id: String(n++), firmId: "a", kind: "plan", planId: "firm", months, credits, amount: 1, status: "paid", startedBy: "x",
  createdAt: startsOn, paidAt: startsOn, startsOn, endsOn: addMonthsToDay(startsOn, months),
});
const extra = (paidAt: string, credits: number): Payment => ({ ...plan(paidAt), kind: "credits", planId: null, months: 0, credits, startsOn: null, endsOn: null });
const left = (payments: Payment[], uses: [string, number][], today: string) =>
  creditsLeft(lotsFrom(payments, (d) => d), uses.map(([day, credits]) => ({ day, credits })), today);

describe("where a plan stands", () => {
  const state = (today: string, ...p: Payment[]) => planStanding(p, today).state;
  it("is active, then late for 7 days, then ended", () => {
    const p = plan("2027-01-10");
    expect(["2027-02-09", "2027-02-10", "2027-02-16", "2027-02-17"].map((d) => state(d, p))).toEqual(["active", "late", "late", "ended"]);
    expect(planStanding([p], "2027-02-12").lastPostDay).toBe("2027-02-16");
  });
  it("counts only paid plans, never waiting, failed or extra credits", () => {
    expect(state("2027-01-10", { ...plan("2027-01-10"), status: "waiting" }, { ...plan("2027-01-10"), status: "failed" }, extra("2027-01-10", 50))).toBe("none");
  });
  it("follows the plan before when paid early or a few days late", () => {
    const p = [plan("2027-01-10")];
    expect(planDates(p, 1, "2027-01-20")).toEqual({ startsOn: "2027-02-10", endsOn: "2027-03-10" });
    expect(planDates(p, 1, "2027-02-14")).toEqual({ startsOn: "2027-02-10", endsOn: "2027-03-10" });
  });
  it("starts today when the old plan is long over, or there was none", () => {
    expect(planDates([plan("2027-01-10")], 12, "2027-04-01")).toEqual({ startsOn: "2027-04-01", endsOn: "2028-04-01" });
    expect(planDates([], 1, "2027-01-31")).toEqual({ startsOn: "2027-01-31", endsOn: "2027-02-28" });
  });
  it("shows a plan that is paid ahead", () => {
    const now = planStanding([plan("2027-01-10"), plan("2027-02-10", 12)], "2027-01-20");
    expect(now).toMatchObject({ state: "active", endsOn: "2028-02-10", next: { months: 12 }, plan: { months: 1 } });
  });
  it("knows which month of a year plan it is", () => {
    expect(planStanding([plan("2027-01-31", 12)], "2027-03-05")).toMatchObject({ monthStart: "2027-02-28", monthEnd: "2027-03-31" });
  });
});

describe("credits", () => {
  it("roll over once, then expire", () => {
    const p = [plan("2027-01-10"), plan("2027-02-10"), plan("2027-03-10")];
    expect(left(p, [["2027-01-12", 50]], "2027-02-10").left).toBe(350);
    expect(left(p, [["2027-01-12", 50]], "2027-03-10").left).toBe(400);
  });
  it("use the ones that expire first, and extra credits last", () => {
    const p = [plan("2027-01-10"), plan("2027-02-10"), extra("2027-01-15", 50)];
    expect(left(p, [["2027-02-11", 210]], "2027-02-11").lots.map((l) => [l.kind, l.left])).toEqual([["plan", 190], ["extra", 50]]);
  });
  it("give a year plan its credits month by month, not all at once", () => {
    const p = [plan("2027-01-10", 12)];
    expect([left(p, [], "2027-01-10").left, left(p, [], "2027-12-20").left]).toEqual([200, 400]);
  });
  it("that are extra never expire", () => expect(left([extra("2027-01-10", 20)], [], "2030-01-01").left).toBe(20));
  it("bought later do not pay for older updates", () => {
    expect(left([plan("2027-01-10", 1, 5), extra("2027-01-20", 20)], [["2027-01-11", 9]], "2027-01-21").left).toBe(20);
  });
});

describe("posting", () => {
  it("needs a plan and enough credits", () => {
    expect(postProblem("none", 9, 1, true)).toMatch(/no plan/);
    expect(postProblem("ended", 9, 1, false)).toMatch(/Ask your admin/);
    expect(postProblem("active", 9, 10, true)).toMatch(/needs 10 credits and you have 9/);
    expect(postProblem("active", 10, 10, true)).toBeNull();
  });
  it("still works for a firm that is a few days late", () => expect(postProblem("late", 1, 1, true)).toBeNull());
});
