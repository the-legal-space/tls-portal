import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientLogOut } from "@/components/client-frame";
import { FirmBadge, FirmStripe } from "@/components/firm-badge";
import { Bone, darkPill, Detail, FolderCard, Greeting, Loading, Notice, PoweredBy, type Tone } from "@/components/ui";
import { getClientHome } from "@/lib/data";
import { agoLabel, formatDate, untilLabel } from "@/lib/dates";
import { STATUS_LABELS, type ClientCaseRow } from "@/lib/types";

// Case names stay out of the browser tab and history.
export const metadata: Metadata = { title: "Your cases" };

export default function ClientCasesPage({ searchParams }: PageProps<"/client/cases">) {
  return (
    <main className="mx-auto max-w-5xl px-6 pt-6">
      <Suspense fallback={<Loading><Bone className="h-10 w-44" /><Bone className="mt-8 h-14 w-64" /><Bone className="mt-8 h-64" /></Loading>}>
        <Home searchParams={searchParams} />
      </Suspense>
      <PoweredBy />
    </main>
  );
}

async function Home({ searchParams }: Pick<PageProps<"/client/cases">, "searchParams">) {
  const { firm: asked } = await searchParams;
  const home = await getClientHome(typeof asked === "string" ? asked : null);

  // The same number is with more than one firm. Their cases never share a screen.
  if (home.kind === "firms") {
    return (
      <>
        <div className="flex justify-end"><ClientLogOut /></div>
        <div className="my-8"><Greeting name={home.name}>Which law firm do you want to see?</Greeting></div>
        <ul className="grid gap-6 md:grid-cols-2">
          {home.firms.map((f) => (
            <li key={f.id} className="min-w-0">
              <Link href={`/client/cases?firm=${f.id}`} className="flex items-center justify-between gap-4 rounded-card border border-line bg-white p-6 hover:bg-head">
                <FirmBadge firm={f} />
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  // A client with one case goes straight to it.
  if (home.cases.length === 1) redirect(`/c/${home.cases[0].id}`);

  return (
    <>
      <FirmStripe colour={home.firm.colour} />
      <div className="flex items-center justify-between gap-3">
        <FirmBadge firm={home.firm} />
        <ClientLogOut />
      </div>
      {home.manyFirms && (
        <Link href="/client/cases" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> Your law firms
        </Link>
      )}
      <div className={home.manyFirms ? "mt-4 mb-8" : "my-8"}><Greeting name={home.name}>Pick a case to see the latest update.</Greeting></div>
      {home.cases.length === 0 ? (
        <Notice title="No cases yet">Your law firm has not added a case for you yet. We will message you when there is an update.</Notice>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {home.cases.map((c) => <li key={c.id} className="min-w-0"><CaseCard row={c} /></li>)}
        </ul>
      )}
    </>
  );
}

const looks: Record<ClientCaseRow["status"], Tone> = { active: "mint", on_hold: "lilac", concluded: "plain" };

function CaseCard({ row: c }: { row: ClientCaseRow }) {
  return (
    <FolderCard fill tone={looks[c.status]} title={STATUS_LABELS[c.status]}>
      <h3 className="text-lg leading-snug font-semibold break-words">{c.title}</h3>
      <dl className="my-6 grid gap-5 border-t border-line pt-6">
        <Detail label={c.lastUpdate ? `Latest update, ${agoLabel(c.lastUpdate.createdAt).toLowerCase()}` : "Latest update"}>
          <span className="line-clamp-2 leading-relaxed font-normal">{c.lastUpdate?.body ?? "No update yet"}</span>
        </Detail>
        {c.status !== "concluded" && (
          <Detail label="Next court date">
            {c.nextCourtDate ? formatDate(c.nextCourtDate) : "Not set"}
            {c.nextCourtDate && <span className="mt-0.5 block font-normal text-muted">{untilLabel(c.nextCourtDate)}</span>}
          </Detail>
        )}
      </dl>
      <Link href={`/c/${c.id}`} className={`${darkPill} mt-auto w-full`}>
        See case <span className="sr-only">{c.title}</span> <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </FolderCard>
  );
}
