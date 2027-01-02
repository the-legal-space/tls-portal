import { ArrowLeft, Pencil, Phone, Send } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteVoice, RemoveUpdate, RetryButton, StatusPicker } from "@/components/case-controls";
import { DocumentList, UpdateFiles } from "@/components/documents";
import { UpdateBody } from "@/components/edit-forms";
import { VoicePlayer } from "@/components/voice-player";
import { Bone, darkPill, Detail, FolderCard, lightPill, Loading, noteBox } from "@/components/ui";
import { getLawyerCase } from "@/lib/data";
import { agoLabel, formatDate, formatTime, untilLabel } from "@/lib/dates";
import { showPhone } from "@/lib/phone";
import type { MessageStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Case" };

export default function CasePage({ params }: PageProps<"/cases/[id]">) {
  return (
    <>
      <Link href="/cases" className="-mt-2 mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden="true" /> All cases
      </Link>
      <Suspense fallback={<CaseLoading />}>
        <CaseView params={params} />
      </Suspense>
    </>
  );
}

const MESSAGE: Record<MessageStatus, { text: string; style: string }> = {
  queued: { text: "Saved, not sent (test mode)", style: "bg-head" },
  sent: { text: "Sent", style: "bg-head" },
  delivered: { text: "Delivered", style: "bg-mint" },
  failed: { text: "Not delivered", style: "bg-rose" },
  cancelled: { text: "Message cancelled", style: "bg-head" },
};

async function CaseView({ params }: Pick<PageProps<"/cases/[id]">, "params">) {
  const found = await getLawyerCase((await params).id);
  if (!found) notFound();

  return (
    <>
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight break-words">{found.title}</h1>
          <Link href={`/clients/${found.clientId}`} className="mt-1 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-ink">
            {found.clientName}
          </Link>
        </div>
        <Link href={`/post?case=${found.id}`} className={`${darkPill} shrink-0`}>
          Post update <Send className="size-3.5" aria-hidden="true" />
        </Link>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:grid-rows-[auto_1fr] lg:items-start">
        <div className="min-w-0 lg:col-start-2">
          <FolderCard tone="rose" title="Case details">
            <StatusPicker caseId={found.id} status={found.status} />
            <dl className="mt-6 grid gap-6">
              <Detail label="Next court date">
                {found.nextCourtDate ? formatDate(found.nextCourtDate) : "Not set"}
                {found.nextCourtDate && <span className="mt-0.5 block font-normal text-muted">{untilLabel(found.nextCourtDate)}</span>}
              </Detail>
              <Detail label="Client phone">{showPhone(found.clientPhone)}</Detail>
            </dl>
            <div className="mt-6 grid gap-3">
              <a href={`tel:${found.clientPhone}`} className={`${lightPill} w-full`}>
                Call client <Phone className="size-4" aria-hidden="true" />
              </a>
              <Link href={`/cases/${found.id}/edit`} className={`${lightPill} w-full`}>
                Edit case name <Pencil className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </FolderCard>
        </div>

        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <FolderCard tone="sky" title={`Updates (${found.updates.filter((u) => !u.removed).length})`}>
            {found.updates.length === 0 ? (
              <p className="text-sm text-muted">No update yet. Post the first one so your client knows you have started.</p>
            ) : (
              <ol className="-my-6 divide-y divide-line">
                {found.updates.map((u) => (
                  <li key={u.id} className="py-6">
                    {u.removed && (
                      <p className="mb-5 rounded-2xl bg-head px-5 py-4 text-sm leading-relaxed">
                        <strong className="font-semibold">Removed</strong> on {formatDate(u.removed.at)} by {u.removed.by}. Your client cannot see this. It stays here as your record.
                      </p>
                    )}
                    <p className="text-sm font-semibold">{agoLabel(u.createdAt)}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {formatDate(u.createdAt)}, {formatTime(u.createdAt)}, by {u.postedBy}{u.editedAt && `. Edited ${formatDate(u.editedAt)}`}
                    </p>
                    <UpdateBody id={u.id} body={u.body} canEdit={u.canEdit}>
                      <RemoveUpdate updateId={u.id} hasFiles={u.files.length > 0 || u.voice !== null} setCourtDate={u.setCourtDate} />
                    </UpdateBody>
                    {u.voice && (
                      <div className="mt-5 max-w-md">
                        <VoicePlayer src={`/voice/${u.voice.id}`} seconds={u.voice.seconds} label={`voice note from ${formatDate(u.createdAt)}`} />
                        {u.canDeleteVoice && <DeleteVoice voiceId={u.voice.id} />}
                      </div>
                    )}
                    {u.voiceDeleted && <p className="mt-3 text-sm text-muted">The voice note was deleted.</p>}
                    <UpdateFiles files={u.files} />
                    {u.messageStatus && (
                      <p className="mt-5 flex flex-wrap items-center gap-3">
                        <span className={`rounded-full px-3.5 py-2 text-xs font-medium ${MESSAGE[u.messageStatus].style}`}>
                          {MESSAGE[u.messageStatus].text}
                        </span>
                        {u.messageStatus === "failed" && !u.removed && <RetryButton updateId={u.id} />}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </FolderCard>
        </div>

        <div className="grid min-w-0 gap-6 lg:col-start-2">
          <FolderCard tone="lilac" title="Documents">
            <DocumentList documents={found.documents} />
          </FolderCard>
          <p className={noteBox}>
            Test mode.{" "}
            <Link href={found.clientLink} prefetch={false} className="font-semibold underline underline-offset-2">
              See what this client sees
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

function CaseLoading() {
  return (
    <Loading>
      <Bone className="h-14 w-64" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Bone className="h-72" />
        <Bone className="h-52" />
      </div>
    </Loading>
  );
}
