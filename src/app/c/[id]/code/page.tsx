import type { Metadata } from "next";
import { Suspense } from "react";
import { ClientEntry, ClientEntryLoading } from "@/components/client-frame";
import { CodeForm } from "@/components/code-form";
import { getFirmPage } from "@/lib/data";
import { firmTab } from "@/lib/firm-tab";
import { SAMPLE_CODE } from "@/lib/sample-store";

type Props = PageProps<"/c/[id]/code">;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return firmTab("Enter your code", await getFirmPage((await searchParams).firm));
}

// The firm comes from the address and never from the case. So this page looks the
// same for every link, and never shows whether a phone number or case exists.
export default function CodePage(props: Props) {
  return <Suspense fallback={<ClientEntryLoading />}><Code {...props} /></Suspense>;
}

async function Code({ params, searchParams }: Props) {
  const firm = await getFirmPage((await searchParams).firm);
  return (
    <ClientEntry firm={firm} note="Enter the 6 number code we sent to your phone.">
      <CodeForm sample={SAMPLE_CODE} linkId={(await params).id} />
    </ClientEntry>
  );
}
