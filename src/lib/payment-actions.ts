"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { EXTRA_PACKS, PLANS, planPrice } from "@/config/plans";
import { product } from "@/config/product";
import type { FormState } from "./account-actions";
import { planStanding, type Payment } from "./credits";
import { lagosToday } from "./dates";
import { autoRenew, checkoutPage, settle } from "./payments";
import { store } from "./sample-store";
import { lawyerSession } from "./session";

// Only admins pay. Prices are worked out here, never taken from the browser.

const LOGGED_OUT = "You have been logged out. Log in and try again.";
const ADMINS = "Only an admin can pay for your firm.";

type Me = NonNullable<Awaited<ReturnType<typeof lawyerSession>>>;
const standingOf = (me: Me) => planStanding(store.payments.filter((p) => p.firmId === me.firm.id), lagosToday());

async function start(me: Me, what: Pick<Payment, "kind" | "planId" | "months" | "credits" | "amount" | "autoRenew">): Promise<never> {
  // Going back and tapping Pay again carries on with the same payment.
  let payment = store.payments.find((p) =>
    p.firmId === me.firm.id && p.startedBy === me.user.id && p.status === "waiting" &&
    p.kind === what.kind && p.planId === what.planId && p.months === what.months && p.credits === what.credits && p.amount === what.amount && p.autoRenew === what.autoRenew && !p.autoFor);
  if (!payment) {
    payment = {
      id: randomUUID(), firmId: me.firm.id, ...what, status: "waiting", startedBy: me.user.id,
      createdAt: new Date().toISOString(), paidAt: null, startsOn: null, endsOn: null, autoFor: null,
    };
    store.payments.push(payment);
  }
  redirect(await checkoutPage(payment));
}

export async function payForPlan(_: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  if (me.member.role !== "admin") return { error: ADMINS };
  const plan = PLANS.find((p) => p.id === form.get("plan"));
  const months = form.get("months") === "12" ? 12 : form.get("months") === "1" ? 1 : null;
  if (!plan || !months) return { error: "Pick a plan first." };
  if (standingOf(me).next) return { error: "You have already paid for your next plan." };
  return start(me, { kind: "plan", planId: plan.id, months, credits: plan.credits, amount: planPrice(plan, months), autoRenew: product.autoRenew && form.get("autoRenew") === "yes" });
}

export async function buyCredits(_: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  if (me.member.role !== "admin") return { error: ADMINS };
  const credits = EXTRA_PACKS.find((n) => String(n) === form.get("credits"));
  if (!credits) return { error: "Pick how many credits you want." };
  const { state } = standingOf(me);
  if (state === "late") return { error: "Renew your plan first. Then you can buy extra credits." };
  if (state !== "active") return { error: "You need a plan before you can buy extra credits." };
  return start(me, { kind: "credits", planId: null, months: 0, credits, amount: credits, autoRenew: false });
}

/** The buttons on our test page. They do what the payment company will do later. */
export async function finishTestPayment(id: string, _: FormState, form: FormData): Promise<FormState> {
  if (!product.testPayments) return { error: "Test payments are closed." };
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  if (me.member.role !== "admin") return { error: ADMINS };
  const payment = store.payments.find((p) => p.id === id && p.firmId === me.firm.id);
  if (!payment) return { error: "We could not find this payment." };
  const answer = form.get("answer");
  if (answer !== "pay" && answer !== "fail") return { error: "Tap one of the buttons." };
  if (payment.status === "waiting") settle(id, answer === "pay" ? { paid: true, amount: payment.amount } : { paid: false });
  revalidatePath("/", "layout");
  redirect(`/credits/receipt/${id}`);
}

/** Any admin can turn it off. Turning it on needs a card, so that happens when they pay. */
export async function turnOffAutoRenew(): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  if (me.member.role !== "admin") return { error: ADMINS };
  if (me.firm.autoRenew) {
    me.firm.autoRenew = null;
    store.activity.push({ at: new Date().toISOString(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "auto_renew_off" });
  }
  revalidatePath("/", "layout");
  return {};
}

/** Test mode only: renews now, so nobody has to wait for the day the plan ends. */
export async function tryAutoRenew(_: FormState, form: FormData): Promise<FormState> {
  if (!product.testPayments) return { error: "Test payments are closed." };
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  if (me.member.role !== "admin") return { error: ADMINS };
  const answer = form.get("answer");
  if (answer !== "pay" && answer !== "fail") return { error: "Tap one of the buttons." };
  if (standingOf(me).next) return { error: "You have already paid for your next plan." };
  const payment = await autoRenew(me.firm, { testFail: answer === "fail" });
  if (!payment) return { error: "Auto renew is off, or was already tried." };
  revalidatePath("/", "layout");
  redirect(`/credits/receipt/${payment.id}`);
}
