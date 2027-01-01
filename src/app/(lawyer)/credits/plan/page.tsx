import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlanForm } from "@/components/pay-forms";
import { Bone, darkPill, Loading, Notice, PageTitle } from "@/components/ui";
import { count } from "@/config/plans";
import { product } from "@/config/product";
import { getPayChoice } from "@/lib/data";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Choose a plan" };

export default function PlanPage() {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Choose" note="Every plan has everything. Only the number of credits changes.">a plan</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-80" /><Bone className="mt-6 h-40" /></Loading>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const { state, plan, next, endsOn, left, auto } = await getPayChoice();
  if (next) {
    return (
      <Notice title="Your next plan is paid" action={<Link href="/credits" className={darkPill}>Back to credits</Link>}>
        It starts on {formatDate(next.startsOn)}. You can choose again after that.
      </Notice>
    );
  }
  const follows = endsOn && state !== "ended";
  return <PlanForm auto={product.autoRenew ? auto !== null : null} now={plan?.planId ?? null} starts={follows ? `This plan follows your last one, from ${formatDate(endsOn)}.${state === "late" && left > 0 ? ` You keep your ${count(left)} credits.` : ""}` : "This plan starts today."} />;
}
