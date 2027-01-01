import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientEntry, ClientEntryLoading } from "@/components/client-frame";
import { PhoneForm } from "@/components/phone-form";
import { getFirmPage, isClientOf } from "@/lib/data";
import { firmTab } from "@/lib/firm-tab";
import { SAMPLE_PHONE } from "@/lib/sample-store";

type Props = PageProps<"/f/[firm]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return firmTab("Client login", await getFirmPage((await params).firm));
}

// Where the Client Login button on a firm's own website goes.
export default function FirmLoginPage({ params }: Props) {
  return <Suspense fallback={<ClientEntryLoading />}><Login params={params} /></Suspense>;
}

async function Login({ params }: Pick<Props, "params">) {
  const firm = await getFirmPage((await params).firm);
  if (!firm) notFound();
  // Someone still signed in on this phone goes straight in.
  if (await isClientOf(firm.id)) redirect(`/f/${firm.slug}/cases`);
  return (
    <ClientEntry firm={firm} note="Enter your phone number to see your case.">
      <PhoneForm sample={SAMPLE_PHONE} firm={firm.slug} />
    </ClientEntry>
  );
}
