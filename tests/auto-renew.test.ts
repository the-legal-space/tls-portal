import { beforeEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { product } from "../src/config/product";
import { renewDuePlans, settle } from "../src/lib/payments";
import { store } from "../src/lib/sample-store";

// Delta's plan ended 2 days ago, so it is the only firm that is due.
const delta = () => store.firms.find((f) => f.id === "delta")!;
const paid = () => store.payments.filter((p) => p.firmId === "delta");
const on = { planId: "solo" as const, months: 1, credits: 7500, amount: 7500, turnedOnBy: "ife" };

beforeEach(() => {
  product.autoRenew = true;
  delta().autoRenew = null;
  store.payments = store.payments.filter((p) => !p.autoFor);
});

test("renews a firm that is due, once, even when the job runs many times at once", async () => {
  delta().autoRenew = on;
  const [before] = paid();
  const runs = await Promise.all([renewDuePlans(), renewDuePlans(), renewDuePlans()]);
  expect(runs.reduce((n, r) => n + r.renewed, 0)).toBe(1);
  expect(paid()).toHaveLength(2);
  expect(paid()[1]).toMatchObject({ status: "paid", amount: 7500, startsOn: before.endsOn, autoFor: before.endsOn });
  expect(delta().autoRenew).toEqual(on);
  expect(await renewDuePlans()).toEqual({ renewed: 0, failed: 0 });
});

test("leaves out firms with auto renew off, and firms we have not approved", async () => {
  expect(await renewDuePlans()).toEqual({ renewed: 0, failed: 0 });
  delta().autoRenew = on;
  delta().status = "declined";
  expect(await renewDuePlans()).toEqual({ renewed: 0, failed: 0 });
  delta().status = "approved";
});

test("a wrong amount is a failed payment, and it is not tried again", async () => {
  delta().autoRenew = on;
  const [{ endsOn }] = paid();
  store.payments.push({ ...paid()[0], id: "x", status: "waiting", paidAt: null, startsOn: null, endsOn: null, autoRenew: true, autoFor: endsOn });
  expect(settle("x", { paid: true, amount: 1 })?.status).toBe("failed");
  expect(await renewDuePlans()).toEqual({ renewed: 0, failed: 0 });
});

test("charges nobody while auto renew is hidden", async () => {
  product.autoRenew = false;
  delta().autoRenew = on;
  expect(await renewDuePlans()).toEqual({ renewed: 0, failed: 0 });
  expect(paid()).toHaveLength(1);
});
