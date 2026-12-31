import type { Metadata } from "next";
import { Suspense } from "react";
import { NewClientForm } from "@/components/new-client-form";
import { Bone, Loading, PageTitle } from "@/components/ui";
import { getLawyer } from "@/lib/data";

export const metadata: Metadata = { title: "Add client" };

export default function NewClientPage() {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Add" note="Save their details once. You can add their cases after.">a client</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /></Loading>}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  await getLawyer();
  return <NewClientForm />;
}
