import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PrintButton } from "@/components/pay-forms";
import { Bone, darkPill, Detail, FolderCard, lightPill, Loading, PageTitle } from "@/components/ui";
import { naira } from "@/config/plans";
import { product } from "@/config/product";
import { getPayment } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/dates";

export const metadata: Metadata = { title: "Payment" };

export default function ReceiptPage({ params }: PageProps<"/credits/receipt/[id]">) {
  return (
    <div className="mx-auto max-w-lg lg:mx-0">
      <PageTitle first="Your" note={`To ${product.company}, for your firm's plan and credits.`}>payment</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-96" /></Loading>}>
        <Receipt params={params} />
      </Suspense>
    </div>
  );
}

async function Receipt({ params }: Pick<PageProps<"/credits/receipt/[id]">, "params">) {
  const p = await getPayment((await params).id);
  const again = p.kind === "credits" ? "/credits/extra" : "/credits/plan";
  const look = { paid: ["mint", "Paid"], failed: ["rose", "Not paid"], waiting: ["plain", "Waiting"] } as const;
  const [tone, side] = look[p.status];
  return (
    <FolderCard tone={tone} title={p.status === "paid" ? "Receipt" : "Payment"} side={side}>
      <p className="text-4xl font-bold tracking-tight">{naira(p.amount)}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {p.status === "paid" && p.title}
        {p.status === "failed" && (p.byItself ? "We could not charge your card to renew your plan. Pay again to carry on." : "This payment did not go through. You can try again.")}
        {p.status === "waiting" && "We have not heard from the payment company yet. This page will change when we do."}
      </p>
      <dl className="mt-6 grid gap-5 border-t border-line pt-6 @sm:grid-cols-2">
        <Detail label="Firm">{p.firmName}</Detail>
        <Detail label="For">{p.title}</Detail>
        <Detail label="Date">{formatDate(p.at)}, {formatTime(p.at)}</Detail>
        <Detail label="Started by">{p.byItself ? `Auto renew, turned on by ${p.paidBy}` : p.paidBy}</Detail>
        {p.status === "paid" && p.autoRenew && !p.byItself && <Detail label="Auto renew">Turned on</Detail>}
        {p.startsOn && p.endsOn && <Detail label="From">{formatDate(p.startsOn)}</Detail>}
        {p.startsOn && p.endsOn && <Detail label="Paid until">{formatDate(p.endsOn)}</Detail>}
        <Detail label="Payment number">{p.number}</Detail>
      </dl>
      {product.testPayments && <p className="mt-6 rounded-2xl bg-head px-5 py-4 text-sm">Test mode. No real money was taken.</p>}
      <div className="mt-6 grid gap-3 print:hidden">
        {p.status !== "paid" && <Link href={again} className={`${darkPill} w-full`}>Try again</Link>}
        <Link href="/credits" className={`${p.status === "paid" ? darkPill : lightPill} w-full`}>Back to credits</Link>
        {p.status === "paid" && <PrintButton />}
      </div>
    </FolderCard>
  );
}
