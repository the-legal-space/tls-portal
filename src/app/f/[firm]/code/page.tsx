import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientEntry, ClientEntryLoading } from "@/components/client-frame";
import { TypedNumberCode } from "@/components/typed-number-code";
import { getFirmPage } from "@/lib/data";
import { firmTab } from "@/lib/firm-tab";
import { pendingPhone } from "@/lib/session";

type Props = PageProps<"/f/[firm]/code">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return firmTab("Enter your code", await getFirmPage((await params).firm));
}

// Looks the same for every number, so it never shows whether one is registered.
export default function FirmCodePage({ params }: Props) {
  return <Suspense fallback={<ClientEntryLoading />}><Code params={params} /></Suspense>;
}

async function Code({ params }: Pick<Props, "params">) {
  const firm = await getFirmPage((await params).firm);
  if (!firm) notFound();
  const pending = await pendingPhone();
  if (!pending || pending.firmId !== firm.id) redirect(`/f/${firm.slug}`);
  return (
    <ClientEntry firm={firm} note="Enter the 6 number code from your phone.">
      <TypedNumberCode phone={pending.phone} firm={firm} />
    </ClientEntry>
  );
}
