import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CaseList } from "@/components/case-list";
import { Bone, darkPill, Greeting, Loading, Notice } from "@/components/ui";
import { getCases, getLawyer, isTeamCheckDue } from "@/lib/data";

export const metadata: Metadata = { title: "Cases" };

export default function CasesPage() {
  return (
    <Suspense fallback={<CasesLoading />}>
      <Cases />
    </Suspense>
  );
}

async function Cases() {
  const [lawyer, cases, checkDue] = await Promise.all([getLawyer(), getCases(), isTeamCheckDue()]);
  return (
    <>
      <Greeting name={lawyer.user.name}>Keep your clients up to date.</Greeting>
      {checkDue && (
        <Link href="/team" className="mt-8 flex items-center justify-between gap-6 rounded-card bg-lilac px-6 py-5 text-sm leading-relaxed font-medium">
          Do all your lawyers still work here? Check your team.
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      )}
      {cases.length === 0 ? (
        <div className="mt-8">
          <Notice title="No cases yet" action={<Link href="/cases/new" className={darkPill}>Add your first case</Link>}>
            Add a client and their case to get started.
          </Notice>
        </div>
      ) : (
        <CaseList cases={cases} />
      )}
    </>
  );
}

function CasesLoading() {
  return (
    <Loading>
      <Bone className="h-9 w-56" />
      <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-3">
        <Bone className="h-32 max-md:col-span-2" />
        <Bone className="h-32" />
        <Bone className="h-32" />
      </div>
      <Bone className="mt-10 h-72" />
      <Bone className="mt-6 h-72" />
    </Loading>
  );
}
