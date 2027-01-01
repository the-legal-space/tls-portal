import type { Viewport } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientEntry } from "@/components/client-frame";
import { TypedNumberCode } from "@/components/typed-number-code";
import { Bone, Loading } from "@/components/ui";
import { firmTab } from "@/lib/firm-tab";
import { pendingPhone } from "@/lib/session";

export const metadata = firmTab("Enter your code", null);
export const viewport: Viewport = { themeColor: "#080808" };

// Looks the same for every number, so it never shows whether one is registered.
export default function ClientCodePage() {
  return (
    <ClientEntry firm={null} note="Enter the 6 number code from your phone.">
      <Suspense fallback={<Loading><Bone className="h-52" /></Loading>}>
        <Form />
      </Suspense>
    </ClientEntry>
  );
}

async function Form() {
  const pending = await pendingPhone();
  if (!pending) redirect("/client");
  return <TypedNumberCode phone={pending.phone} firm={null} />;
}
