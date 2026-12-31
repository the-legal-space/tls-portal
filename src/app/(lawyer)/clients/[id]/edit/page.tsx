import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditClientForm } from "@/components/edit-forms";
import { Bone, Loading, PageTitle } from "@/components/ui";
import { getClientPage } from "@/lib/data";

export const metadata: Metadata = { title: "Edit client" };

export default function EditClientPage({ params }: PageProps<"/clients/[id]/edit">) {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Edit" note="Fix their name or phone number.">this client</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /></Loading>}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

async function Form({ params }: Pick<PageProps<"/clients/[id]/edit">, "params">) {
  const client = await getClientPage((await params).id);
  if (!client) notFound();
  return <EditClientForm client={{ id: client.id, name: client.name, phone: client.phone, cases: client.cases.length }} />;
}
