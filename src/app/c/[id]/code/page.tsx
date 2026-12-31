import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { ClientEntry } from "@/components/client-frame";
import { CodeForm } from "@/components/code-form";
import { Bone, Loading, noteBox } from "@/components/ui";
import { SAMPLE_CODE } from "@/lib/sample-store";

export const metadata: Metadata = { title: "Enter your code" };
export const viewport: Viewport = { themeColor: "#080808" };

// This page looks the same for every link, so it never shows whether a phone
// number or case exists.
export default function CodePage({ params }: PageProps<"/c/[id]/code">) {
  return (
    <ClientEntry note="Enter the 6 number code we sent to your phone.">
      <Suspense fallback={<Loading><Bone className="h-32" /></Loading>}>
        <Form params={params} />
      </Suspense>
      <p className={`${noteBox} mt-6`}>Test mode. No code is sent. Use {SAMPLE_CODE}.</p>
    </ClientEntry>
  );
}

async function Form({ params }: Pick<PageProps<"/c/[id]/code">, "params">) {
  return <CodeForm linkId={(await params).id} />;
}
