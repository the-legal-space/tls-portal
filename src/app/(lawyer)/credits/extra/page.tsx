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
      <PageTitle first="Extra" note="For a busy month. 1 credit is ₦1.">credits</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /></Loading>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const { state } = await getPayChoice();
  if (state === "active") return <ExtraForm />;
  return (
    <Notice title={state === "none" ? "Choose a plan first" : "Renew your plan first"} action={<Link href="/credits/plan" className={darkPill}>{state === "none" ? "Choose a plan" : "Renew"}</Link>}>
      You need a plan that is paid before you can buy extra credits.
    </Notice>
  );
}
