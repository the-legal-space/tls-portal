import type { Metadata } from "next";
import { Suspense } from "react";
import { NewCaseForm } from "@/components/new-case-form";
import { Bone, Loading, PageTitle } from "@/components/ui";
import { getClients } from "@/lib/data";

export const metadata: Metadata = { title: "New case" };

export default function NewCasePage({ searchParams }: PageProps<"/cases/new">) {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Add" note="Pick one of your clients, or add a new one.">a new case</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /><Bone className="mt-6 h-32" /></Loading>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/cases/new">, "searchParams">) {
  const [{ next, client }, clients] = await Promise.all([searchParams, getClients()]);
  const pickedId = clients.some((c) => c.id === client) ? String(client) : "";
  return <NewCaseForm key={pickedId} thenPost={next === "post"} clients={clients} pickedId={pickedId} />;
}
