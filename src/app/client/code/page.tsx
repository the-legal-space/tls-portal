import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientEntry } from "@/components/client-frame";
import { CodeForm } from "@/components/code-form";
import { Bone, FolderCard, Loading, noteBox } from "@/components/ui";
import { showPhone } from "@/lib/phone";
import { SAMPLE_CODE } from "@/lib/sample-store";
import { pendingPhone } from "@/lib/session";

export const metadata: Metadata = { title: "Enter your code" };

// Looks the same for every number, so it never shows whether one is registered.
export default function ClientCodePage() {
  return (
    <ClientEntry note="Enter the 6 number code from your phone.">
      <FolderCard tone="sky" title="Your code">
        <Suspense fallback={<Loading><Bone className="h-52" /></Loading>}>
          <Form />
        </Suspense>
      </FolderCard>
      <p className={`${noteBox} mt-6`}>Test mode. No code is sent. Use {SAMPLE_CODE}.</p>
    </ClientEntry>
  );
}

async function Form() {
  const phone = await pendingPhone();
  if (!phone) redirect("/client");
  return (
    <>
      <p className="mb-6 text-sm leading-relaxed text-muted">
        If <strong className="font-semibold whitespace-nowrap text-ink">{showPhone(phone)}</strong> is with a law firm, we sent it a code. No code? Check with your law firm.
      </p>
      <CodeForm linkId={null} />
      <Link href="/client" className="mt-1 grid min-h-11 w-full place-items-center text-sm font-semibold underline underline-offset-4">
        Use another number
      </Link>
    </>
  );
}
