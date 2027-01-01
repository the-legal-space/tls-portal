import { LogOut, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/application-form";
import { Bone, Detail, FolderCard, lightPill, Loading, Notice, PageTitle } from "@/components/ui";
import { logOut } from "@/lib/account-actions";
import { getApplications } from "@/lib/data";
import { formatDate } from "@/lib/dates";
import { showPhone } from "@/lib/phone";
import type { FirmApplication } from "@/lib/types";

export const metadata: Metadata = { title: "Firm approvals" };

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="-mb-8"><PageTitle first="Firm" note="You cannot see any firm's clients or cases here.">approvals</PageTitle></div>
        <form action={logOut} className="shrink-0">
          <button type="submit" className={lightPill}>Log out <LogOut className="size-4" aria-hidden="true" /></button>
        </form>
      </header>
      <Suspense fallback={<Loading><Bone className="h-80" /></Loading>}>
        <Applications />
      </Suspense>
    </main>
  );
}

async function Applications() {
  const all = await getApplications();
  const waiting = all.filter((f) => f.status === "pending");
  const decided = all.filter((f) => f.status !== "pending").sort((a, b) => (b.decidedAt ?? "").localeCompare(a.decidedAt ?? ""));
  return (
    <>
      <h2 className="mb-6 text-lg font-semibold">Waiting ({waiting.length})</h2>
      {waiting.length === 0 ? (
        <Notice title="Nothing to check">New sign ups will show here.</Notice>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 md:items-start">
          {waiting.map((f) => <li key={f.id} className="min-w-0"><Application firm={f} /></li>)}
        </ul>
      )}
      {decided.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-6 text-lg font-semibold">Decided</h2>
          <ul className="divide-y divide-line rounded-card border border-line bg-white px-6">
            {decided.map((f) => (
              <li key={f.id} className="flex flex-col items-start gap-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0">
                  <span className="block font-semibold break-words">{f.name}</span>
                  <span className="mt-1 block leading-relaxed text-muted">
                    {f.decidedAt && formatDate(f.decidedAt)}, {f.decidedBy}
                    {f.plan && <span className="block">{f.plan}</span>}
                    {f.declineReason && <span className="block break-words">{f.declineReason}</span>}
                  </span>
                </span>
                <span className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium ${f.status === "approved" ? "bg-mint" : "bg-rose"}`}>
                  {f.status === "approved" ? "Approved" : "Turned down"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Application({ firm }: { firm: FirmApplication }) {
  const rows = [
    ["Contact", firm.contactName],
    ["Phone they gave", showPhone(firm.contactPhone)],
    ["Email", firm.contactEmail],
    ...(firm.cacNumber ? [["CAC number", firm.cacNumber]] : []),
    ["Enrolment number", firm.enrolmentNumber],
    ["Signed up", formatDate(firm.createdAt)],
  ];
  return (
    <FolderCard tone={firm.kind === "solo" ? "lilac" : "sky"} title={firm.kind === "solo" ? "Lawyer who works alone" : "Law firm"}>
      <p className="text-lg leading-snug font-semibold break-words">{firm.name}</p>
      {firm.sameNumberAs.length > 0 && (
        <p className="mt-5 flex items-start gap-3 rounded-2xl bg-rose px-5 py-4 text-sm leading-relaxed font-medium">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Take care. {firm.sameNumberAs.join(", ")} gave the same CAC or enrolment number.
        </p>
      )}
      <dl className="mt-6 grid gap-5 border-t border-line pt-6 @sm:grid-cols-2">
        {rows.map(([k, v]) => <Detail key={k} label={k}>{v}</Detail>)}
      </dl>
      <ApplicationForm firmId={firm.id} kind={firm.kind} />
    </FolderCard>
  );
}
