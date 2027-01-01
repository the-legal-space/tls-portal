"use client";

import { ArrowRight, Printer } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, type ReactNode } from "react";
import { count, EXTRA_PACKS, naira, PLANS, planPrice, updatesIn, WARN_DAYS, YEAR_PRICE_MONTHS, LATE_DAYS, type PlanId } from "@/config/plans";
import type { FormState } from "@/lib/account-actions";
import { buyCredits, finishTestPayment, payForPlan, tryAutoRenew, turnOffAutoRenew } from "@/lib/payment-actions";
import { safely } from "@/lib/safely";
import { ActionForm } from "./action-form";
import { FormError } from "./fields";
import { darkPill, FolderCard, lightPill } from "./ui";

/** A big choice to tap. The whole box works, and arrow keys move between them. */
function Choice({ name, value, checked, onPick, children }: {
  name: string; value: string; checked: boolean; onPick: () => void; children: ReactNode;
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border border-line bg-white px-5 py-4 transition-colors hover:bg-head has-checked:border-ink has-checked:bg-head has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
      <input type="radio" name={name} value={value} checked={checked} onChange={onPick} className="size-5 shrink-0 accent-ink" />
      {children}
    </label>
  );
}

const Total = ({ amount, children }: { amount: number; children: ReactNode }) => (
  <div className="rounded-card bg-head px-6 py-5">
    <p className="text-xs text-muted">You pay</p>
    <p className="mt-1 text-2xl font-bold tracking-tight" aria-live="polite">{naira(amount)}</p>
    <p className="mt-2 text-sm leading-relaxed text-muted">{children}</p>
  </div>
);

const PayButton = ({ pending }: { pending: boolean }) => (
  <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
    {pending ? "Please wait" : "Go to payment"} <ArrowRight className="size-4" aria-hidden="true" />
  </button>
);

export function PlanForm({ now, starts, auto }: { now: PlanId | null; starts: string; /** Null hides it. */ auto: boolean | null }) {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(payForPlan(previous, form)), {});
  const [id, setId] = useState<PlanId>(now ?? "firm");
  const [months, setMonths] = useState(1);
  const [renews, setRenews] = useState(auto === true);
  const plan = PLANS.find((p) => p.id === id)!;
  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="sky" title="1. Pick a plan">
        <div role="radiogroup" aria-label="Plan" className="grid gap-3">
          {PLANS.map((p) => (
            <Choice key={p.id} name="plan" value={p.id} checked={id === p.id} onPick={() => setId(p.id)}>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{p.name}</span>
                <span className="mt-1 block text-sm text-muted">{count(p.credits)} credits, about {updatesIn(p.credits)} updates{p.id === now && ". Your plan now"}</span>
              </span>
              <span className="shrink-0 text-right text-sm">
                <span className="block text-base font-semibold">{naira(p.price)}</span>
                <span className="text-muted">a month</span>
              </span>
            </Choice>
          ))}
        </div>
      </FolderCard>
      <FolderCard tone="lilac" title="2. How long">
        <div role="radiogroup" aria-label="How long" className="grid gap-3 @md:grid-cols-2">
          <Choice name="months" value="1" checked={months === 1} onPick={() => setMonths(1)}>
            <span><span className="block font-semibold">1 month</span><span className="mt-1 block text-sm text-muted">{naira(planPrice(plan, 1))}</span></span>
          </Choice>
          <Choice name="months" value="12" checked={months === 12} onPick={() => setMonths(12)}>
            <span><span className="block font-semibold">1 year</span><span className="mt-1 block text-sm text-muted">{naira(planPrice(plan, 12))}. {12 - YEAR_PRICE_MONTHS} months free</span></span>
          </Choice>
        </div>
      </FolderCard>
      {auto !== null && <FolderCard tone="mint" title="3. Auto renew">
        <label className="-m-2 flex min-h-11 cursor-pointer items-start gap-4 rounded-2xl p-2">
          <input type="checkbox" name="autoRenew" value="yes" checked={renews} onChange={(e) => setRenews(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-ink" />
          <span>
            <span className="block font-semibold">Renew my plan for me</span>
            <span className="mt-1 block text-sm leading-relaxed text-muted">
              We charge {naira(planPrice(plan, months))} to your card each {months === 12 ? "year" : "month"}, on the day your plan ends. We tell you here {WARN_DAYS} days before. Turn it off any time.
            </span>
          </span>
        </label>
      </FolderCard>}
      <Total amount={planPrice(plan, months)}>
        {starts} {months === 12 && `You get ${count(plan.credits)} credits every month. `}
        Credits you do not use expire, unless you renew within {LATE_DAYS} days after your plan ends.
      </Total>
      <FormError>{state.error}</FormError>
      <PayButton pending={pending} />
    </ActionForm>
  );
}

export function ExtraForm() {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(buyCredits(previous, form)), {});
  const [credits, setCredits] = useState<number>(EXTRA_PACKS[1]);
  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="mint" title="How many credits">
        <div role="radiogroup" aria-label="How many credits" className="grid gap-3 @md:grid-cols-2">
          {EXTRA_PACKS.map((n) => (
            <Choice key={n} name="credits" value={String(n)} checked={credits === n} onPick={() => setCredits(n)}>
              <span><span className="block font-semibold">{count(n)} credits</span><span className="mt-1 block text-sm text-muted">{naira(n)}, about {updatesIn(n)} updates</span></span>
            </Choice>
          ))}
        </div>
      </FolderCard>
      <Total amount={credits}>Extra credits last as long as your plan month. Renew within {LATE_DAYS} days after it ends and what is left rolls over once.</Total>
      <FormError>{state.error}</FormError>
      <PayButton pending={pending} />
    </ActionForm>
  );
}

/** Asks first, because turning it on again needs a card. */
export function AutoRenewOff() {
  const [asking, setAsking] = useState(false);
  const [state, act, pending] = useActionState<FormState, FormData>(() => safely(turnOffAutoRenew()), {});
  if (!asking) return <button type="button" onClick={() => setAsking(true)} className={`${lightPill} mt-4 w-full`}>Turn off auto renew</button>;
  return (
    <ActionForm act={act} className="mt-4 grid gap-3">
      <p className="text-sm leading-relaxed">You will have to pay by hand when your plan ends. To turn it on again, tick it the next time you pay.</p>
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${darkPill} w-full`}>{pending ? "Please wait" : "Yes, turn it off"}</button>
      <button type="button" onClick={() => setAsking(false)} className={`${lightPill} w-full`}>Keep it on</button>
    </ActionForm>
  );
}

/** Test mode only. Stands in for the day the plan ends. */
export function TestRenew() {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(tryAutoRenew(previous, form)), {});
  return (
    <ActionForm act={act} className="grid gap-3">
      <FormError>{state.error}</FormError>
      <button type="submit" name="answer" value="pay" disabled={pending} className={`${lightPill} w-full`}>Renew now</button>
      <button type="submit" name="answer" value="fail" disabled={pending} className={`${lightPill} w-full`}>Make the card fail</button>
    </ActionForm>
  );
}

/** Stands in for the payment company's own page. */
export function TestCheckout({ id, amount }: { id: string; amount: number }) {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(finishTestPayment(id, previous, form)), {});
  return (
    <ActionForm act={act} className="mt-6 grid gap-3">
      <FormError>{state.error}</FormError>
      <button type="submit" name="answer" value="pay" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Please wait" : `Pay ${naira(amount)}`}
      </button>
      <button type="submit" name="answer" value="fail" disabled={pending} className={`${lightPill} min-h-13 w-full text-base`}>Make it fail</button>
      <Link href="/credits" className={`${lightPill} min-h-13 w-full text-base`}>Cancel</Link>
    </ActionForm>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={`${lightPill} w-full`}>
      Print or save <Printer className="size-4" aria-hidden="true" />
    </button>
  );
}
