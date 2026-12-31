import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientEntry } from "@/components/client-frame";
import { PhoneForm } from "@/components/phone-form";
import { Bone, FolderCard, Loading, noteBox } from "@/components/ui";
import { showPhone } from "@/lib/phone";
import { SAMPLE_PHONES } from "@/lib/sample-store";
import { clientSession } from "@/lib/session";

export const metadata: Metadata = { title: "See your case" };

export default function ClientLoginPage() {
  return (
    <ClientEntry note="Enter your phone number to see your case.">
      <FolderCard tone="sky" title="Client login">
        <Suspense fallback={<Loading><Bone className="h-44" /></Loading>}>
          <Form />
        </Suspense>
      </FolderCard>
      <div className={`${noteBox} mt-6`}>
        <p>Test mode. Try one of these numbers.</p>
        <ul className="mt-2 grid gap-1">
          {SAMPLE_PHONES.map((p) => <li key={p.phone}>{showPhone(p.phone)}: {p.who}</li>)}
        </ul>
      </div>
    </ClientEntry>
  );
}

/** Someone still signed in on this phone goes straight in. */
async function Form() {
  if (await clientSession()) redirect("/client/cases");
  return <PhoneForm />;
}
