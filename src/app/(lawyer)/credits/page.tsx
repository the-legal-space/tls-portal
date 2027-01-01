import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRenewOff, TestRenew } from "@/components/pay-forms";
import { Bone, darkPill, Detail, FolderCard, lightPill, Loading, noteBox, PageTitle, type Tone } from "@/components/ui";
import { count, LATE_DAYS, naira, planOf, UPDATE_CREDITS, updatesIn, VOICE_UPDATE_CREDITS } from "@/config/plans";
import { product } from "@/config/product";
import type { PlanState } from "@/lib/credits";
import { getBilling } from "@/lib/data";
import { addDays, formatDate, formatMonth } from "@/lib/dates";

export const metadata: Metadata = { title: "Credits" };

export default function CreditsPage() {
  return (
    <>
      <PageTitle first="Your" note={`An update uses ${UPDATE_CREDITS} credits, or ${VOICE_UPDATE_CREDITS} with a voice note.`}>credits</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /><Bone className="mt-6 h-64" /></Loading>}>
        <Credits />
      </Suspense>
    </>
  );
}

const stateLook: Record<PlanState, { tone: Tone; side: string }> = {
  none: { tone: "rose", side: "No plan" },
  active: { tone: "sky", side: "Active" },
  late: { tone: "rose", side: "Renew now" },
  ended: { tone: "rose", side: "Ended" },
};

async function Credits() {
  const { admin, credits, payments } = await getBilling();
  const { state, plan, next, endsOn, lastPostDay, monthStart, monthEnd, left, lots, used, past, auto } = credits;
  const canPost = state === "active" || state === "late";
  const details = plan && planOf(plan.planId)!;
  const ask = admin ? "" : " Ask your admin.";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="grid min-w-0 gap-6">
        {admin && auto?.tried && auto.failed && state === "active" && (
          <p role="status" className="rounded-card bg-rose px-6 py-5 text-sm leading-relaxed font-medium">
            Your card did not work, so we could not renew your plan. It is paid until {formatDate(endsOn!)}. Pay again so you can keep posting.
          </p>
        )}
        {!canPost || state === "late" ? (
          <p role="status" className="rounded-card bg-rose px-6 py-5 text-sm leading-relaxed font-medium">
            {state === "none" && `Your firm needs a plan before you can post updates.${ask}`}
            {state === "late" && admin && auto?.failed && "Your card did not work. "}
            {state === "late" && lastPostDay && `Your plan ended on ${formatDate(endsOn!)}. ${left > 0 ? `Renew by ${formatDate(lastPostDay)} to keep your ${count(left)} credits. After that they expire.` : "Renew to carry on."}${ask}`}
            {state === "ended" && `Your plan has ended and your credits have expired, so you cannot post updates. Your clients can still see their cases.${ask}`}
          </p>
        ) : null}

        <FolderCard tone={left < UPDATE_CREDITS || !canPost ? "rose" : "mint"} title="Credits left">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-5xl font-bold tracking-tight">{count(left)}</span>
            <span className="text-muted">{left === 1 ? "credit" : "credits"} left</span>
          </p>
          {canPost && <p className="mt-2 text-sm text-muted">About {count(updatesIn(left))} updates</p>}
          {plan && monthStart && (
            <>
              <div
                role="progressbar" aria-label="Credits used" aria-valuemin={0} aria-valuemax={used + left} aria-valuenow={used}
                className="mt-6 h-3 overflow-hidden rounded-full bg-head"
              >
                <div className="h-full rounded-full bg-ink" style={{ width: `${used + left ? (used / (used + left)) * 100 : 0}%` }} />
              </div>
              <p className="mt-4 text-sm font-semibold">{count(used)} used since {formatDate(monthStart)}</p>
            </>
          )}
          {lots.length > 0 && (
            <dl className="mt-6 grid gap-5 border-t border-line pt-6 @md:grid-cols-2">
              {lots.map((lot, i) => (
                <Detail key={i} label={lot.kind === "extra" ? "Extra credits" : `From ${formatDate(lot.from)}`}>
                  {count(lot.left)} left
                  <span className="mt-0.5 block font-normal text-muted">
                    {lot.renewBy ? `Renew by ${formatDate(lot.renewBy)} to keep these` : lot.until ? `Use by ${formatDate(addDays(lot.until, -1))}` : "Ready when you have a plan"}
                  </span>
                </Detail>
              ))}
            </dl>
          )}
          {state !== "none" && (
            <p className="mt-6 border-t border-line pt-6 text-sm leading-relaxed text-muted">
              {admin && "1 credit is ₦1. "}Credits you do not use expire when your plan ends. Renew within {LATE_DAYS} days after that and they roll over to the next month, once.
            </p>
          )}
          {admin && state === "active" && (
            <Link href="/credits/extra" className={`${left < UPDATE_CREDITS ? darkPill : lightPill} mt-6 w-full sm:w-auto`}>
              Buy extra credits <Plus className="size-4" aria-hidden="true" />
            </Link>
          )}
        </FolderCard>

        {admin && payments.length > 0 && (
          <FolderCard tone="plain" title="Payments">
            <ul className="-my-5 divide-y divide-line text-sm">
              {payments.map((p) => (
                <li key={p.id}>
                  <Link href={`/credits/receipt/${p.id}`} className="group flex items-center gap-4 py-5">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold break-words group-hover:underline">{p.title}</span>
                      <span className="mt-1 block text-muted">{formatDate(p.at)}{p.status === "failed" && ". Not paid"}</span>
                    </span>
                    <span className={`shrink-0 font-semibold ${p.status === "failed" ? "text-muted line-through" : ""}`}>{naira(p.amount)}</span>
                    <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </FolderCard>
        )}
      </div>

      <div className="grid min-w-0 gap-6">
        <FolderCard tone={stateLook[state].tone} title="Plan" side={stateLook[state].side}>
          {details && plan && endsOn ? (
            <>
              <p className="text-lg leading-snug font-semibold">{details.name}</p>
              <dl className="mt-6 grid gap-5 border-t border-line pt-6">
                <Detail label="Credits each month">{count(plan.credits)}</Detail>
                <Detail label={canPost && state !== "late" ? "Paid until" : "Ended on"}>{formatDate(endsOn)}</Detail>
                {state === "active" && monthEnd && (monthEnd < endsOn) && <Detail label="Next credits">{formatDate(monthEnd)}</Detail>}
                {admin && product.autoRenew && (
                  <Detail label="Auto renew">
                    {!auto ? "Off" : auto.failed ? "Your card did not work" : "On"}
                    <span className="mt-0.5 block font-normal text-muted">
                      {!auto ? "Tick it the next time you pay." : auto.failed ? "Pay again to carry on." : `We charge ${naira(auto.amount)} on ${formatDate(auto.chargeOn)}.`}
                    </span>
                  </Detail>
                )}
                {next && <Detail label="Next plan, already paid">{planOf(next.planId)!.name}, from {formatDate(next.startsOn)}</Detail>}
              </dl>
            </>
          ) : (
            <p className="text-sm leading-relaxed text-muted">Pick a plan to start posting updates.</p>
          )}
          {admin && !next && (
            <Link href="/credits/plan" className={`${state === "active" ? lightPill : darkPill} mt-6 w-full`}>
              {state === "none" ? "Choose a plan" : "Renew or change plan"}
            </Link>
          )}
          {admin && auto && <AutoRenewOff />}
        </FolderCard>

        {admin && product.testPayments && auto && !auto.tried && !auto.failed && !next && (
          <FolderCard tone="plain" title="Test auto renew">
            <p className="mb-6 text-sm leading-relaxed text-muted">See what happens on the day your plan ends. No real money is taken.</p>
            <TestRenew />
          </FolderCard>
        )}

        <FolderCard tone="lilac" title="Used in past months">
          {past.length === 0 ? (
            <p className="text-sm leading-relaxed text-muted">This is your first month.</p>
          ) : (
            <ul className="-my-5 divide-y divide-line text-sm">
              {past.map((p) => (
                <li key={p.month} className="flex items-center justify-between gap-4 py-5">
                  <span className="font-semibold">{formatMonth(p.month)}</span>
                  <span className="shrink-0 text-muted">{count(p.used)} used</span>
                </li>
              ))}
            </ul>
          )}
        </FolderCard>
        {product.testPayments && <p className={noteBox}>Test mode. No real money is taken.</p>}
      </div>
    </div>
  );
}
