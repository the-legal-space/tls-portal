import "server-only";
import { randomUUID } from "node:crypto";
import { product } from "@/config/product";
import { autoStanding, planDates, type Payment } from "./credits";
import { lagosToday } from "./dates";
import { store, type SampleFirm } from "./sample-store";

// The only file that knows who takes the money. To connect Paystack or another company:
//   1. checkoutPage() starts the payment with them, using payment.id as the reference, and returns their page.
//   2. Their signed message to our server, checked first, calls settle(). Never trust the browser coming back.
//   3. Later, when product.autoRenew is on: chargeSavedCard() charges the card saved from the last payment, for auto renew.
//   4. Later too: call /api/renew once a day. See src/app/api/renew/route.ts.
//   5. Set product.testPayments to false, which closes our test page.

/** Where the admin goes to pay. */
export async function checkoutPage(payment: Payment) {
  if (product.testPayments) return `/credits/checkout/${payment.id}`;
  throw new Error("No payment company is connected");
}

/**
 * The payment company told us what happened. They may say it twice, so a paid one never
 * changes again. With a database, do all of this in one step with the firm's row locked.
 */
export function settle(id: string, result: { paid: true; amount: number } | { paid: false }) {
  const payment = store.payments.find((p) => p.id === id);
  if (!payment || payment.status === "paid") return payment;
  if (!result.paid || result.amount !== payment.amount) {
    payment.status = "failed";
    return payment;
  }
  const mine = store.payments.filter((p) => p.firmId === payment.firmId);
  if (payment.kind === "plan") {
    Object.assign(payment, planDates(mine, payment.months, lagosToday()));
    // Paying by hand sets auto renew again, on or off. Auto renew itself leaves it as it is.
    const firm = store.firms.find((f) => f.id === payment.firmId)!;
    if (!payment.autoFor) {
      const { planId, months, credits, amount, startedBy } = payment;
      firm.autoRenew = payment.autoRenew ? { planId, months, credits, amount, turnedOnBy: startedBy } : null;
    }
  }
  payment.status = "paid";
  payment.paidAt = new Date().toISOString();
  store.activity.push({
    at: payment.paidAt, firmId: payment.firmId, actor: "lawyer", actorId: payment.startedBy,
    action: payment.autoFor ? "auto_renew" : payment.kind === "plan" ? "pay_plan" : "buy_credits",
  });
  return payment;
}

/** Charges the saved card. In test mode no money moves, and it works unless told to fail. */
async function chargeSavedCard(payment: Payment, testFail: boolean) {
  if (!product.testPayments) throw new Error("No payment company is connected");
  settle(payment.id, testFail ? { paid: false } : { paid: true, amount: payment.amount });
}

/**
 * Renews one firm's plan with its saved card. The payment is saved before the card is charged, and
 * there is one for each end day, so a firm is never charged twice. The database enforces this too.
 */
export async function autoRenew(firm: SampleFirm, { testFail = false } = {}) {
  if (!product.autoRenew) return null;
  const auto = autoStanding(firm.autoRenew, store.payments.filter((p) => p.firmId === firm.id), lagosToday());
  if (!auto || auto.tried || auto.failed) return null;
  const payment: Payment = {
    id: randomUUID(), firmId: firm.id, kind: "plan", planId: auto.planId, months: auto.months, credits: auto.credits, amount: auto.amount,
    status: "waiting", startedBy: auto.turnedOnBy, createdAt: new Date().toISOString(), paidAt: null, startsOn: null, endsOn: null,
    autoRenew: true, autoFor: auto.chargeOn,
  };
  store.payments.push(payment);
  await chargeSavedCard(payment, testFail);
  return payment;
}

/** Does nothing while auto renew is hidden. Otherwise, every firm whose plan ended and has auto renew on. Safe to run more than once a day. */
export async function renewDuePlans() {
  let renewed = 0, failed = 0;
  if (!product.autoRenew) return { renewed, failed };
  for (const firm of store.firms) {
    const auto = autoStanding(firm.autoRenew, store.payments.filter((p) => p.firmId === firm.id), lagosToday());
    if (firm.status !== "approved" || !auto?.due) continue;
    try {
      const payment = await autoRenew(firm);
      if (payment?.status === "paid") renewed++;
      else failed++;
    } catch {
      // One firm's problem must not stop the others.
      failed++;
    }
  }
  return { renewed, failed };
}
