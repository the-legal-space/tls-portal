/**
 * 1 credit is 1 naira. Change prices here only. Payments already made keep their old price.
 * How we worked these out is kept out of this project, because anyone can read it on GitHub.
 */
export const PLANS = [
  { id: "solo", name: "Solo", price: 7_500, credits: 7_500 },
  { id: "firm", name: "Firm", price: 15_000, credits: 15_000 },
  { id: "big", name: "Big firm", price: 35_000, credits: 35_000 },
] as const;
export type Plan = (typeof PLANS)[number];
export type PlanId = Plan["id"];

/** A year costs 10 months, so 2 are free. */
export const YEAR_PRICE_MONTHS = 10;
export const EXTRA_PACKS = [2_000, 5_000, 10_000, 20_000] as const;
/** What an update costs, with its message, reminders and login codes. */
export const UPDATE_CREDITS = 70;
export const VOICE_UPDATE_CREDITS = 100;
/** After a plan ends, a firm has this long to renew and keep its credits. Lawyers can still post with them. */
export const LATE_DAYS = 7;

/** With auto renew on, we tell the admin this many days before we charge. */
export const WARN_DAYS = 3;

export const planOf = (id: string | null) => PLANS.find((p) => p.id === id);
export const planPrice = (plan: Plan, months: number) => plan.price * (months === 12 ? YEAR_PRICE_MONTHS : months);
export const costOf = (voice: boolean) => (voice ? VOICE_UPDATE_CREDITS : UPDATE_CREDITS);
export const updatesIn = (credits: number) => Math.floor(credits / UPDATE_CREDITS);
/** 15,000 */
export const count = (n: number) => n.toLocaleString("en-GB");
export const naira = (amount: number) => `₦${count(amount)}`;
