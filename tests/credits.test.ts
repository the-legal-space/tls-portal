import { describe, expect, it } from "vitest";
import { costOf, PLANS, updatesIn } from "../src/config/plans";
import { autoStanding, creditsLeft, lotsFrom, planDates, planStanding, postProblem, type Payment } from "../src/lib/credits";
import { addMonthsToDay } from "../src/lib/dates";

let n = 0;
const plan = (startsOn: string, months = 1, credits = 200): Payment => ({
  id: String(n++), firmId: "a", kind: "plan", planId: "firm", months, credits, amount: 1, status: "paid", startedBy: "x",
  createdAt: startsOn, paidAt: startsOn, startsOn, endsOn: addMonthsToDay(startsOn, months), autoRenew: false, autoFor: null,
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

describe("credits expire like data", () => {
  const jan = plan("2027-01-10"), feb = plan("2027-02-10"), mar = plan("2027-03-10");
  it("can be used in the 7 days after the plan ends, then they are gone", () => {
    expect(["2027-02-09", "2027-02-10", "2027-02-16", "2027-02-17"].map((d) => left([jan], [], d).left)).toEqual([200, 200, 200, 0]);
    expect(left([jan], [], "2027-02-12").lots[0].renewBy).toBe("2027-02-16");
  });
  it("roll over when the firm renews in time, even on the last day", () => {
    const renewed = { ...plan("2027-01-10"), ...planDates([jan], 1, "2027-02-16"), paidAt: "2027-02-16" };
    expect(left([jan, renewed], [["2027-01-12", 50], ["2027-02-12", 20]], "2027-02-16").left).toBe(330);
  });
  it("do not come back when the firm renews a day too late", () => {
    const renewed = { ...plan("2027-01-10"), ...planDates([jan], 1, "2027-02-17") };
    expect(left([jan, renewed], [], "2027-02-17").left).toBe(200);
  });
  it("roll over once, so they never pile up", () => {
    expect(left([jan, feb, mar], [["2027-01-12", 50]], "2027-03-10").left).toBe(400);
  });
  it("roll over inside a year plan, which gives credits month by month", () => {
    const year = [plan("2027-01-10", 12)];
    expect([left(year, [], "2027-01-10").left, left(year, [], "2027-12-20").left, left(year, [], "2028-01-17").left]).toEqual([200, 400, 0]);
  });
  it("use the ones that expire first", () => {
    expect(left([jan, feb], [["2027-02-11", 210]], "2027-02-11").lots.map((l) => l.left)).toEqual([190]);
  });
  it("follow the same rule when they are extra", () => {
    const more = extra("2027-01-15", 50);
    expect(left([jan, more], [], "2027-02-16").left).toBe(250);
    expect(left([jan, more], [], "2027-02-17").left).toBe(0);
    expect(left([jan, feb, more], [], "2027-03-09").left).toBe(450);
    expect(left([jan, feb, mar, more], [], "2027-03-10").left).toBe(400);
  });
  it("paid for between two plans wait for the next one", () => {
    const more = extra("2027-03-01", 50);
    expect(left([jan, more], [], "2027-06-01").left).toBe(50);
    expect(left([jan, more, plan("2027-06-01")], [], "2027-06-30").left).toBe(250);
  });
  it("bought later do not pay for older updates", () => {
    expect(left([plan("2027-01-10", 1, 5), extra("2027-01-20", 20)], [["2027-01-11", 9]], "2027-01-21").left).toBe(20);
  });
});

describe("prices", () => {
  it("make 1 credit worth 1 naira in every plan", () => {
    for (const p of PLANS) expect(p.credits).toBe(p.price);
    expect(PLANS.map((p) => updatesIn(p.credits))).toEqual([107, 214, 500]);
    expect([costOf(false), costOf(true)]).toEqual([70, 100]);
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

describe("auto renew", () => {
  const auto = { planId: "firm" as const, months: 1, credits: 200, amount: 1, turnedOnBy: "x" };
  const jan = plan("2027-01-10");
  const at = (today: string, ...more: Payment[]) => autoStanding(auto, [jan, ...more], today);
  const attempt = (status: Payment["status"]): Payment => ({ ...plan("2027-02-10"), status, startsOn: null, endsOn: null, autoFor: "2027-02-10" });
  it("charges on the day the plan ends, not before, and never after the 7 days", () => {
    expect(["2027-02-09", "2027-02-10", "2027-02-16", "2027-02-17"].map((d) => at(d)?.due)).toEqual([false, true, true, false]);
    expect(at("2027-01-20")).toMatchObject({ chargeOn: "2027-02-10", failed: false });
  });
  it("tries once, even while the first try is waiting", () => {
    expect(at("2027-02-10", attempt("waiting"))).toMatchObject({ due: false, tried: true, failed: false });
    expect(at("2027-02-11", attempt("failed"))).toMatchObject({ due: false, failed: true });
  });
  it("is due again a month after it worked, on the new end day", () => {
    const paid: Payment = { ...plan("2027-02-10"), autoFor: "2027-02-10" };
    expect(at("2027-02-10", paid)).toMatchObject({ due: false, tried: false, chargeOn: "2027-03-10" });
    expect(at("2027-03-10", paid)?.due).toBe(true);
  });
  it("does nothing when it is off or there was never a plan", () => {
    expect(autoStanding(null, [jan], "2027-02-10")).toBeNull();
    expect(autoStanding(auto, [], "2027-02-10")).toBeNull();
  });
});
