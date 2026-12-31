import type { Metadata } from "next";
import { Suspense } from "react";
import { Bone, Detail, FolderCard, Loading, noteBox, PageTitle } from "@/components/ui";
import { product } from "@/config/product";
import { getCredits } from "@/lib/data";
import { formatDate, formatMonth } from "@/lib/dates";

export const metadata: Metadata = { title: "Credits" };

export default function CreditsPage() {
  return (
    <>
      <PageTitle first="Your" note={`An update uses 1 credit, or ${product.voiceCredits} with a voice note. Credits you do not use roll over to the next month, then expire.`}>credits</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /><Bone className="mt-6 h-64" /></Loading>}>
        <Credits />
      </Suspense>
    </>
  );
}

async function Credits() {
  const { month, used, total, rolledLeft, newLeft, extra, included, renewsOn, rolledEnd, newEnd, past } = await getCredits();
  const left = rolledLeft + newLeft;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="grid min-w-0 gap-6">
        <FolderCard tone={left === 0 ? "rose" : "mint"} title={formatMonth(month)}>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="text-5xl font-bold tracking-tight">{left}</span>
            <span className="text-muted">{left === 1 ? "credit" : "credits"} left</span>
          </p>
          <div
            role="progressbar"
            aria-label="Credits used this month"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={Math.min(used, total)}
            className="mt-6 h-3 overflow-hidden rounded-full bg-head"
          >
            <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min((used / total) * 100, 100)}%` }} />
          </div>
          <p className="mt-4 text-sm font-semibold">{used} of {total} used</p>
          <p className="mt-1 text-sm leading-relaxed text-muted">You get {included} new credits on {formatDate(renewsOn)}.</p>
          <dl className="mt-6 grid gap-5 border-t border-line pt-6 @md:grid-cols-2">
            {total > included && (
              <Detail label="Rolled over from last month">
                {rolledLeft} left
                {rolledLeft > 0 && <span className="mt-0.5 block font-normal text-muted">Expires after {formatDate(rolledEnd)}</span>}
              </Detail>
            )}
            <Detail label="New this month">
              {newLeft} left
              {newLeft > 0 && <span className="mt-0.5 block font-normal text-muted">Expires after {formatDate(newEnd)}</span>}
            </Detail>
          </dl>
          {extra > 0 && (
            <p className="mt-5 rounded-2xl bg-rose px-5 py-4 text-sm leading-relaxed font-medium">
              You have used {extra} more than your {total} credits. You can still post updates.
            </p>
          )}
        </FolderCard>
        <p className={noteBox}>Test mode. {included} credits a month is an example. You are not charged.</p>
      </div>

      <FolderCard tone="lilac" title="Past months">
        {past.length === 0 ? (
          <p className="text-sm leading-relaxed text-muted">This is your first month.</p>
        ) : (
          <ul className="-my-5 divide-y divide-line text-sm">
            {past.map((p) => (
              <li key={p.month} className="flex items-center justify-between gap-4 py-5">
                <span className="font-semibold">{formatMonth(p.month)}</span>
                <span className="shrink-0 text-muted">{p.used} used</span>
              </li>
            ))}
          </ul>
        )}
      </FolderCard>
    </div>
  );
}
