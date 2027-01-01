import "server-only";
import { product } from "@/config/product";
import { planDates, type Payment } from "./credits";
import { lagosToday } from "./dates";
import { store } from "./sample-store";

// The only file that knows who takes the money. To connect Paystack or another company:
//   1. checkoutPage() starts the payment with them, using payment.id as the reference, and returns their page.
//   2. Their signed message to our server, checked first, calls settle(). Never trust the browser coming back.
//   3. Set product.testPayments to false, which closes our test page.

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
  if (payment.kind === "plan") Object.assign(payment, planDates(mine, payment.months, lagosToday()));
  payment.status = "paid";
  payment.paidAt = new Date().toISOString();
  store.activity.push({
    at: payment.paidAt, firmId: payment.firmId, actor: "lawyer", actorId: payment.startedBy,
    action: payment.kind === "plan" ? "pay_plan" : "buy_credits",
  });
  return payment;
}
