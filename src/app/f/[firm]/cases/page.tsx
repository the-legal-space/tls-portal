import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientLogOut } from "@/components/client-frame";
import { FirmBadge, FirmStripe } from "@/components/firm-badge";
import { Bone, ClientFooter, darkPill, Detail, FolderCard, Greeting, Loading, Notice, type Tone } from "@/components/ui";
import { getClientHome, getFirmPage } from "@/lib/data";
import { agoLabel, formatDate, untilLabel } from "@/lib/dates";
import { firmTab } from "@/lib/firm-tab";
import { clientCasePath } from "@/lib/slug";
import { STATUS_LABELS, type ClientCaseRow } from "@/lib/types";

type Props = PageProps<"/f/[firm]/cases">;

// Case names stay out of the browser tab and history.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return firmTab("Your cases", await getFirmPage((await params).firm));
}

export default function ClientCasesPage({ params }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-6 pt-6">
      <Suspense fallback={<Loading><Bone className="h-10 w-44" /><Bone className="mt-8 h-14 w-64" /><Bone className="mt-8 h-64" /></Loading>}>
        <Home params={params} />
      </Suspense>
      <ClientFooter />
    </main>
  );
}

async function Home({ params }: Pick<Props, "params">) {
  const home = await getClientHome((await params).firm);

  // A client with one case goes straight to it.
  if (home.cases.length === 1) redirect(clientCasePath(home.cases[0].id, home.firm.slug));

  return (
    <>
      <FirmStripe colour={home.firm.colour} />
      <div className="flex items-center justify-between gap-3">
        <FirmBadge firm={home.firm} />
        <ClientLogOut firm={home.firm.slug} />
      </div>
      <div className="my-8"><Greeting name={home.name}>Pick a case to see the latest update.</Greeting></div>
      {home.cases.length === 0 ? (
        <Notice title="No cases yet">Your law firm has not added a case for you yet. We will message you when there is an update.</Notice>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2">
          {home.cases.map((c) => <li key={c.id} className="min-w-0"><CaseCard row={c} firm={home.firm.slug} /></li>)}
        </ul>
      )}
    </>
  );
}

const looks: Record<ClientCaseRow["status"], Tone> = { active: "mint", on_hold: "lilac", concluded: "plain" };

function CaseCard({ row: c, firm }: { row: ClientCaseRow; firm: string }) {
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
      <Link href={clientCasePath(c.id, firm)} className={`${darkPill} mt-auto w-full`}>
        See case <span className="sr-only">{c.title}</span> <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </FolderCard>
  );
}
