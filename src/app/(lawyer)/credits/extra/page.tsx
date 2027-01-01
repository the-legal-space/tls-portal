import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ExtraForm } from "@/components/pay-forms";
import { Bone, darkPill, Loading, Notice, PageTitle } from "@/components/ui";
import { getPayChoice } from "@/lib/data";

export const metadata: Metadata = { title: "Buy extra credits" };

export default function ExtraPage() {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Extra" note="For a busy month. If you need more every month, a bigger plan costs less.">credits</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /></Loading>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const { state } = await getPayChoice();
  if (state === "active" || state === "late") return <ExtraForm />;
  return (
    <Notice title="Choose a plan first" action={<Link href="/credits/plan" className={darkPill}>Choose a plan</Link>}>
      You need a plan before you can buy extra credits.
    </Notice>
  );
}
