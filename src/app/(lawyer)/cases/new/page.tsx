import type { Metadata } from "next";
import { Suspense } from "react";
import { NewCaseForm } from "@/components/new-case-form";
import { Bone, Loading, PageTitle } from "@/components/ui";
import { getLawyer } from "@/lib/data";

export const metadata: Metadata = { title: "New case" };

export default function NewCasePage({ searchParams }: PageProps<"/cases/new">) {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Add" note="For a client you already have, use the same name and number.">a new case</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-64" /><Bone className="mt-6 h-32" /></Loading>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/cases/new">, "searchParams">) {
  const [{ next }] = await Promise.all([searchParams, getLawyer()]);
  return <NewCaseForm thenPost={next === "post"} />;
}
