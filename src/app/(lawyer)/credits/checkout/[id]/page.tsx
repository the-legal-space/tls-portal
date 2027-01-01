import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { TestCheckout } from "@/components/pay-forms";
import { Bone, FolderCard, Loading, PageTitle } from "@/components/ui";
import { naira } from "@/config/plans";
import { product } from "@/config/product";
import { getPayment } from "@/lib/data";

export const metadata: Metadata = { title: "Test payment" };

export default function CheckoutPage({ params }: PageProps<"/credits/checkout/[id]">) {
  return (
    <div className="mx-auto max-w-lg lg:mx-0">
      <PageTitle first="Test" note="The payment company's page will open here. For now, no real money is taken.">payment</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-80" /></Loading>}>
        <Checkout params={params} />
      </Suspense>
    </div>
  );
}

async function Checkout({ params }: Pick<PageProps<"/credits/checkout/[id]">, "params">) {
  if (!product.testPayments) notFound();
  const payment = await getPayment((await params).id);
  if (payment.status !== "waiting") redirect(`/credits/receipt/${payment.id}`);
  return (
    <FolderCard tone="sky" title={payment.title}>
      <p className="text-xs text-muted">{payment.firmName} pays</p>
      <p className="mt-1 text-4xl font-bold tracking-tight">{naira(payment.amount)}</p>
      {payment.autoRenew && (
        <p className="mt-4 text-sm leading-relaxed text-muted">Auto renew is on. This card will be charged again each {payment.months === 12 ? "year" : "month"}, until you turn it off.</p>
      )}
      <TestCheckout id={payment.id} amount={payment.amount} />
    </FolderCard>
  );
}
