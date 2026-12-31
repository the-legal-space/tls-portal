import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditCaseForm } from "@/components/edit-forms";
import { Bone, Loading, PageTitle } from "@/components/ui";
import { getCaseToEdit } from "@/lib/data";

export const metadata: Metadata = { title: "Edit case" };

export default function EditCasePage({ params }: PageProps<"/cases/[id]/edit">) {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Edit" note="Fix the case name or the client's details.">this case</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-32" /><Bone className="mt-6 h-64" /></Loading>}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

async function Form({ params }: Pick<PageProps<"/cases/[id]/edit">, "params">) {
  const found = await getCaseToEdit((await params).id);
  if (!found) notFound();
  return <EditCaseForm found={found} />;
}
