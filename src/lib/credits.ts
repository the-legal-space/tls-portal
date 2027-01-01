import { count, LATE_DAYS, type PlanId } from "../config/plans";
import { addDays, addMonthsToDay } from "./dates";

// Plans and credits, worked out from what a firm has paid. Days are Lagos days, as 2027-01-31.
// An end day is the first day that is no longer paid for.

export type Payment = {
  id: string;
  firmId: string;
  kind: "plan" | "credits";
  planId: PlanId | null;
  /** 1 or 12 for a plan, 0 for extra credits. */
  months: number;
  /** For a plan, the credits for each month. */
  credits: number;
  /** In naira. Fixed when the payment starts. */
  amount: number;
  status: "waiting" | "paid" | "failed";
  startedBy: string;
  createdAt: string;
  paidAt: string | null;
  /** Set when a plan is paid. */
  startsOn: string | null;
  endsOn: string | null;
  /** The admin ticked auto renew when paying for this plan. */
  autoRenew: boolean;
  /** Set when auto renew made this payment: the day the plan before it ends. One try for each such day. */
  autoFor: string | null;
};
/** What the admin agreed to. It keeps this price until they pay again themselves. */
export type AutoRenew = Pick<Payment, "planId" | "months" | "credits" | "amount"> & { turnedOnBy: string };
type PlanPayment = Payment & { startsOn: string; endsOn: string };
export type PlanState = "none" | "active" | "late" | "ended";

const plansIn = (payments: Payment[]) =>
  payments
    .filter((p): p is PlanPayment => p.kind === "plan" && p.status === "paid" && !!p.startsOn && !!p.endsOn)
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn));

/** Where a firm stands today. */
export function planStanding(payments: Payment[], today: string) {
  const plans = plansIn(payments);
  const last = plans.at(-1);
  if (!last) return { state: "none" as PlanState, plan: null, next: null, endsOn: null, lastPostDay: null, monthStart: null, monthEnd: null };
  const plan = plans.findLast((p) => p.startsOn <= today) ?? last;
  let month = 0;
  while (month + 1 < plan.months && addMonthsToDay(plan.startsOn, month + 1) <= today) month++;
  const state: PlanState = today < last.endsOn ? "active" : today < addDays(last.endsOn, LATE_DAYS) ? "late" : "ended";
  return {
    state, plan,
    /** Already paid for, and starts after this one. */
    next: plans.find((p) => p.startsOn > today) ?? null,
    endsOn: last.endsOn,
    lastPostDay: addDays(last.endsOn, LATE_DAYS - 1),
    monthStart: addMonthsToDay(plan.startsOn, month),
    monthEnd: addMonthsToDay(plan.startsOn, month + 1),
  };
}

/** A new plan follows the one before, so paying early or a few days late never changes the dates. */
export function planDates(payments: Payment[], months: number, today: string) {
  const { state, endsOn } = planStanding(payments, today);
  const startsOn = endsOn && state !== "ended" ? endsOn : today;
  return { startsOn, endsOn: addMonthsToDay(startsOn, months) };
}

/**
 * Auto renew charges on the day the plan ends, once. If that fails the admin has the 7 days to pay
 * by hand. It never charges after those days, because the firm may have left.
 */
export function autoStanding(auto: AutoRenew | null, payments: Payment[], today: string) {
  const { state, endsOn } = planStanding(payments, today);
  if (!auto || !endsOn) return null;
  const tried = payments.find((p) => p.autoFor === endsOn);
  return {
    ...auto,
    chargeOn: endsOn,
    failed: tried?.status === "failed" || state === "ended",
    due: state === "late" && !tried,
    tried: !!tried,
  };
}

export type Lot = {
  kind: "plan" | "extra";
  amount: number;
  from: string;
  until: string | null;
  /** The last day to renew and keep these. Null when the next month is already paid. */
  renewBy: string | null;
};

/**
 * Like phone data. Credits last until their plan month ends. If the next month is paid, in time or
 * up to 7 days late, what is left rolls over to it once. If not, it expires after those 7 days.
 * A year plan is already paid, so its months roll over by themselves.
 */
export function lotsFrom(payments: Payment[], dayOf: (iso: string) => string): Lot[] {
  const months = plansIn(payments).flatMap((p) =>
    Array.from({ length: p.months }, (_, i) => ({
      amount: p.credits, from: addMonthsToDay(p.startsOn, i), to: addMonthsToDay(p.startsOn, i + 1),
    })));
  const life = (i: number) => {
    const next = months[i + 1];
    const late = addDays(months[i].to, LATE_DAYS);
    return next?.from === months[i].to ? { until: next.to, renewBy: null } : { until: late, renewBy: addDays(late, -1) };
  };
  const extra = payments
    .filter((p) => p.kind === "credits" && p.status === "paid" && p.paidAt)
    .map((p): Lot => {
      const from = dayOf(p.paidAt!);
      // Paid between two plans, which is rare: they wait for the next plan, so no money is lost.
      const i = months.findIndex((m) => from < m.to);
      return { kind: "extra", amount: p.credits, from, ...(i < 0 ? { until: null, renewBy: null } : life(i)) };
    });
  return [...months.map(({ amount, from }, i): Lot => ({ kind: "plan", amount, from, ...life(i) })), ...extra];
}

/** What is left today. The credits that expire first are used first, so a firm loses as few as possible. */
export function creditsLeft(lots: Lot[], uses: { day: string; credits: number }[], today: string) {
  const open = lots
    .map((lot) => ({ ...lot, left: lot.amount }))
    .sort((a, b) => (a.until ?? "9999").localeCompare(b.until ?? "9999") || a.from.localeCompare(b.from));
  const live = (lot: Lot, day: string) => lot.from <= day && (!lot.until || day < lot.until);
  for (const use of uses.toSorted((a, b) => a.day.localeCompare(b.day))) {
    let need = use.credits;
    for (const lot of open) {
      if (need === 0) break;
      if (!live(lot, use.day)) continue;
      const taken = Math.min(need, lot.left);
      lot.left -= taken;
      need -= taken;
    }
  }
  const now = open.filter((lot) => live(lot, today));
  return { left: now.reduce((sum, lot) => sum + lot.left, 0), lots: now.filter((lot) => lot.left > 0) };
}

/** Why this update cannot be posted, or null. Clients can always read what was posted before. */
export function postProblem(state: PlanState, left: number, cost: number, admin: boolean) {
  const who = (admins: string, others: string) => (admin ? admins : others);
  if (state === "none") return `Your firm has no plan yet. ${who("Choose one on the Credits page.", "Ask your admin to choose one.")}`;
  if (state === "ended") return `Your firm's plan has ended. ${who("Renew it on the Credits page.", "Ask your admin to renew it.")}`;
  if (left < cost) {
    return `This update needs ${count(cost)} credits and you have ${count(left)}. ${who("Buy more on the Credits page.", "Ask your admin to buy more.")}`;
  }
  return null;
}
