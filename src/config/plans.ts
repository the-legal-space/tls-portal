/** Prices are in naira. Change them here only. Payments already made keep their old price. */
export const PLANS = [
  { id: "solo", name: "Solo", price: 7_500, credits: 80 },
  { id: "firm", name: "Firm", price: 15_000, credits: 200 },
  { id: "big", name: "Big firm", price: 35_000, credits: 500 },
] as const;
export type Plan = (typeof PLANS)[number];
export type PlanId = Plan["id"];

/** A year costs 10 months, so 2 are free. */
export const YEAR_PRICE_MONTHS = 10;
export const EXTRA_CREDIT_PRICE = 100;
export const EXTRA_PACKS = [20, 50, 100, 200] as const;
/** After a plan ends, lawyers can still post for this long, with the credits they have left. */
export const LATE_DAYS = 7;

export const planOf = (id: string | null) => PLANS.find((p) => p.id === id);
export const planPrice = (plan: Plan, months: number) => plan.price * (months === 12 ? YEAR_PRICE_MONTHS : months);
export const naira = (amount: number) => `₦${amount.toLocaleString("en-GB")}`;
