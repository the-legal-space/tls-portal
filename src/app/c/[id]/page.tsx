import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientLogOut } from "@/components/client-frame";
import { DocumentList, UpdateFiles } from "@/components/documents";
import { FirmBadge, FirmStripe } from "@/components/firm-badge";
import { Bone, ClientFooter, FolderCard, Greeting, Loading } from "@/components/ui";
import { firmTab } from "@/lib/firm-tab";
import { VoicePlayer } from "@/components/voice-player";
import { getClientCase, getFirmPage } from "@/lib/data";
import { agoLabel, formatDate, formatTime, formatWeekday, untilLabel } from "@/lib/dates";

type Props = PageProps<"/c/[id]">;

// The case name stays out of the browser tab and history. The firm comes from the
// address, never from the case, so a stranger cannot learn whose case a link opens.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return firmTab("Your case", await getFirmPage((await searchParams).firm));
}

export default function ClientCasePage({ params, searchParams }: Props) {
  return (
    <main className="mx-auto max-w-5xl px-6 pt-6">
      <Suspense fallback={<CaseLoading />}>
        <ClientCaseView params={params} searchParams={searchParams} />
      </Suspense>
      <ClientFooter />
    </main>
  );
}

async function ClientCaseView({ params, searchParams }: Props) {
  const { id } = await params;
  const found = await getClientCase(id);
  if (!found) {
    const firm = await getFirmPage((await searchParams).firm);
    redirect(`/c/${encodeURIComponent(id)}/code${firm ? `?firm=${firm.slug}` : ""}`);
  }
  const [latest, ...earlier] = found.updates;

  return (
    <>
      <FirmStripe colour={found.firm.colour} />
      <div className="flex items-center justify-between gap-3">
        <FirmBadge firm={found.firm} />
        <ClientLogOut firm={found.firm.slug} />
      </div>
      {found.back && (
        <Link href={found.back.href} className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> {found.back.label}
        </Link>
      )}
      <div className={found.back ? "mt-4 mb-8" : "my-8"}>
        <Greeting name={found.clientName}>{found.title}</Greeting>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <FolderCard tone="sky" title="Latest update">
          {latest ? (
            <>
              <p className="text-lg leading-relaxed font-medium break-words whitespace-pre-line sm:text-xl sm:leading-relaxed">
                {latest.body}
              </p>
              {latest.voice && (
                <div className="mt-6 max-w-md">
                  <VoicePlayer src={`/voice/${latest.voice.id}`} seconds={latest.voice.seconds} />
                </div>
              )}
              <UpdateFiles files={latest.files} />
              <p className="mt-5 text-sm text-muted">
                {agoLabel(latest.createdAt)}, {formatTime(latest.createdAt)}{latest.editedAt && `. Edited ${formatDate(latest.editedAt)}`}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">No update yet. We will message you when there is one.</p>
          )}
        </FolderCard>

        <div className="grid gap-6 lg:row-span-2">
          <FolderCard tone="rose" title="Next court date" side={found.nextCourtDate && untilLabel(found.nextCourtDate)}>
            {found.nextCourtDate ? (
              <>
                <p className="text-xl leading-snug font-bold">{formatDate(found.nextCourtDate)}</p>
                <p className="mt-1.5 text-sm text-muted">{formatWeekday(found.nextCourtDate)}</p>
              </>
            ) : (
              <p className="text-sm text-muted">
                {found.status === "concluded" ? "This case is concluded." : found.status === "on_hold" ? "This case is on hold." : "No court date set yet."}
              </p>
            )}
          </FolderCard>

          <FolderCard tone="lilac" title="Documents">
            <DocumentList documents={found.documents} />
          </FolderCard>
        </div>

        {earlier.length > 0 && (
          <FolderCard tone="plain" title="Earlier updates">
            <ul className="-my-6 divide-y divide-line">
              {earlier.map((u) => (
                <li key={u.id} className="py-6">
                  <p className="leading-relaxed break-words whitespace-pre-line">{u.body}</p>
                  {u.voice && (
                    <div className="mt-5 max-w-md">
                      <VoicePlayer src={`/voice/${u.voice.id}`} seconds={u.voice.seconds} label={`voice note from ${formatDate(u.createdAt)}`} />
                    </div>
                  )}
                  <p className="mt-2 text-sm text-muted">{formatDate(u.createdAt)}{u.editedAt && `. Edited ${formatDate(u.editedAt)}`}</p>
                </li>
              ))}
            </ul>
          </FolderCard>
        )}
      </div>
    </>
  );
}

function CaseLoading() {
  return (
    <Loading>
      <Bone className="h-10 w-44" />
      <Bone className="mt-7 h-14 w-64" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Bone className="h-52" />
        <Bone className="h-36" />
      </div>
    </Loading>
  );
}
