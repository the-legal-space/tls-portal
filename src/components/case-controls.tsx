"use client";

import { EyeOff, RotateCw, Trash2 } from "lucide-react";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { deleteVoice, retryMessage, setCaseStatus } from "@/lib/actions";
import { removeUpdate } from "@/lib/edit-actions";
import { STATUS_LABELS, type CaseStatus } from "@/lib/types";
import { darkPill, lightPill } from "./ui";

const FAILED = "We could not save this. Check your internet and try again.";

export function StatusPicker({ caseId, status }: { caseId: string; status: CaseStatus }) {
  const [shown, setShown] = useOptimistic(status);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  return (
    <div>
      <div role="group" aria-label="Case status" className="grid grid-cols-3 gap-1 rounded-full bg-ink p-1">
        {(Object.keys(STATUS_LABELS) as CaseStatus[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={shown === s}
            disabled={pending}
            onClick={() =>
              start(async () => {
                setShown(s);
                const result = await setCaseStatus(caseId, s).catch(() => ({ error: FAILED }));
                setError(result.error ?? "");
              })
            }
            className={`min-h-11 rounded-full px-0.5 text-[0.8125rem] max-[359px]:text-xs font-semibold transition-colors ${
              shown === s ? "bg-white text-ink" : "text-white hover:bg-white/10"
            }`}
          >
            {STATUS_LABELS[s]}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

export function RetryButton({ updateId }: { updateId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await retryMessage(updateId).catch(() => ({ error: FAILED }));
            setError(result.error ?? "");
          })
        }
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-xs font-semibold hover:bg-head"
      >
        {pending ? "Sending" : "Try again"} <RotateCw className="size-3.5" aria-hidden="true" />
      </button>
      {error && <span role="alert" className="text-xs font-medium text-danger">{error}</span>}
    </>
  );
}

export function DeleteVoice({ voiceId }: { voiceId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => dialog.current?.showModal()}
        className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"
      >
        <Trash2 className="size-4" aria-hidden="true" /> {pending ? "Deleting" : "Delete voice note"}
      </button>
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <dialog
        ref={dialog}
        aria-labelledby={`delete-${voiceId}`}
        className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-card bg-white p-6 text-ink backdrop:bg-black/40"
      >
        <h2 id={`delete-${voiceId}`} className="text-lg font-semibold">Delete this voice note?</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Your client can no longer play it, and you cannot get it back. The written update stays. The credits stay used.
        </p>
        <div className="mt-6 grid gap-3">
          <button
            type="button"
            className={`${darkPill} w-full`}
            onClick={() => {
              dialog.current?.close();
              start(async () => {
                const result = await deleteVoice(voiceId).catch(() => ({ error: FAILED }));
                setError(result.error ?? "");
              });
            }}
          >
            Yes, delete
          </button>
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className={`${lightPill} w-full`}>Keep it</button>
        </div>
      </dialog>
    </>
  );
}

export function RemoveUpdate({ updateId, hasFiles, setCourtDate }: { updateId: string; hasFiles: boolean; setCourtDate: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4"
      >
        <EyeOff className="size-4" aria-hidden="true" /> {pending ? "Removing" : "Remove"}<span className="sr-only"> this update</span>
      </button>
      {error && <p role="alert" className="w-full text-sm font-medium text-danger">{error}</p>}
      <dialog
        ref={dialog}
        aria-labelledby={`remove-${updateId}`}
        className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-card bg-white p-6 text-ink backdrop:bg-black/40"
      >
        <h2 id={`remove-${updateId}`} className="text-lg font-semibold">Remove this update?</h2>
        <div className="mt-3 grid gap-3 text-sm leading-relaxed text-muted">
          <p>Your client can no longer see it{hasFiles && " or open what was sent with it"}. They may have seen it already.</p>
          {setCourtDate && <p>The court date it set will go back to the one before.</p>}
          <p>Your firm keeps a record. The credits stay used. You cannot undo this.</p>
        </div>
        <div className="mt-6 grid gap-3">
          <button
            type="button"
            className={`${darkPill} w-full`}
            onClick={() => {
              dialog.current?.close();
              start(async () => {
                const result = await removeUpdate(updateId).catch(() => ({ error: FAILED }));
                setError(result.error ?? "");
              });
            }}
          >
            Yes, remove
          </button>
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className={`${lightPill} w-full`}>Keep it</button>
        </div>
      </dialog>
    </>
  );
}
