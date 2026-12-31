import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClientList } from "@/components/client-list";
import { Bone, darkPill, Loading, Notice, PageTitle } from "@/components/ui";
import { getClients } from "@/lib/data";

export const metadata: Metadata = { title: "Clients" };

export default function ClientsPage() {
  return (
    <>
      <PageTitle first="Your" note="Find a client by name, phone number or case. Tap one to see all their cases.">clients</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-11" /><Bone className="mt-6 h-96" /></Loading>}>
        <Clients />
      </Suspense>
    </>
  );
}

async function Clients() {
  const clients = await getClients();
  if (clients.length === 0) {
    return (
      <Notice title="No clients yet" action={<Link href="/clients/new" className={darkPill}>Add your first client</Link>}>
        Add a client, then add their case.
      </Notice>
    );
  }
  return <ClientList clients={clients} />;
}
