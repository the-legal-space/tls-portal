import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientEntry } from "@/components/client-frame";
import { PhoneForm } from "@/components/phone-form";
import { Bone, Loading } from "@/components/ui";
import { SAMPLE_PHONE } from "@/lib/sample-store";
import { clientSession } from "@/lib/session";

export const metadata: Metadata = { title: "See your case" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function ClientLoginPage() {
  return (
    <ClientEntry note="Enter your phone number to see your case.">
      <Suspense fallback={<Loading><Bone className="h-44" /></Loading>}>
        <Form />
      </Suspense>
    </ClientEntry>
  );
}

/** Someone still signed in on this phone goes straight in. */
async function Form() {
  if (await clientSession()) redirect("/client/cases");
  return <PhoneForm sample={SAMPLE_PHONE} />;
}
