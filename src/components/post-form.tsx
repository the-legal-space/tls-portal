"use client";

import { Check, ChevronDown, FolderPlus, Paperclip, Send, X } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { postUpdate, type PostState } from "@/lib/actions";
import { formatDate } from "@/lib/dates";
import { messageText } from "@/lib/message";
import { ACCEPT, checkFiles } from "@/lib/files";
import type { CaseRow } from "@/lib/types";
import { costOf, count } from "@/config/plans";
import { FIRST_LINES, READY_LINES } from "@/config/ready-lines";
import { CasePicker } from "./case-picker";
import { field, FormError } from "./fields";
import { darkPill, FolderCard, lightPill } from "./ui";
import { VoiceRecorder, type Recording } from "./voice-recorder";

type Props = {
  firmName: string;
  today: string;
  pickedId: string;
  creditsLeft: number;
  cases: Pick<CaseRow, "id" | "title" | "clientName" | "status" | "nextCourtDate">[];
};

export function PostForm(props: Props) {
  // A new round gives a clean form with a new key.
  const [round, setRound] = useState(0);
  return <Round key={round} {...props} pickedId={round ? "" : props.pickedId} onAgain={() => setRound(round + 1)} />;
}

function Round({ firmName, today, pickedId, creditsLeft, cases, onAgain }: Props & { onAgain: () => void }) {
  const [state, send, pending] = useActionState<PostState, FormData>(async (previous, form) => {
    try {
      return await postUpdate(previous, form);
    } catch {
      // Slow or no internet. The text stays in the form and the key stops a double post.
      return { status: "error", message: "We could not send this. Check your internet and tap Send again." };
    }
  }, { status: "idle" });
  const [caseId, setCaseId] = useState(pickedId);
  const [body, setBody] = useState("");
  const [courtDate, setCourtDate] = useState("");
  const [key] = useState(() => Math.random().toString(36).slice(2) + Date.now().toString(36));
  const [files, setFiles] = useState<File[]>([]);
  const [voice, setVoice] = useState<Recording | null>(null);
  const [recording, setRecording] = useState(false);
  const fileProblem = checkFiles(files);
  const cost = costOf(voice !== null);
  const over = cost - creditsLeft;
  const [allLines, setAllLines] = useState(false);
  const picked = cases.find((c) => c.id === caseId);

  if (state.status === "posted") {
    return (
      <div className="rounded-card border border-line bg-white px-6 py-12 text-center" role="status">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-mint">
          <Check className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-xl font-semibold">Update posted</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
          {state.clientName} can now see it on {state.caseTitle}.
          {state.files > 0 && ` ${state.files} ${state.files === 1 ? "file was" : "files were"} added.`}
          {state.voice && " Your voice note was added."}
        </p>
        <p className="mt-4 text-sm font-semibold">{state.credits} credits used</p>
        <p className="mx-auto mt-4 max-w-sm rounded-2xl bg-head px-5 py-4 text-sm">
          {state.sending ? "We are sending the message now. The case page shows if it arrives." : "Test mode. The message was saved but not sent."}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" className={darkPill} onClick={onAgain}>Post another</button>
          <Link href={`/cases/${state.caseId}`} className={lightPill}>View case</Link>
        </div>
      </div>
    );
  }

  return (
    <form
      // Early taps on slow phones are held by React and sent once the page is ready.
      // Without this the browser would put the form text in the web address.
      action={send}
      onSubmit={(e) => {
        // Send it ourselves, because React clears the form after an action, even on an error.
        e.preventDefault();
        if (fileProblem || recording || over > 0) return;
        const form = new FormData(e.currentTarget);
        form.delete("files");
        files.forEach((f) => form.append("files", f));
        if (voice) {
          form.set("voice", voice.blob, "voice");
          form.set("voiceSeconds", String(voice.seconds));
        }
        startTransition(() => send(form));
      }}
      className="grid gap-6"
    >
      <input type="hidden" name="key" value={key} />

      {/* Above the next cards, so the open list is never behind them. */}
      <div className="relative z-10">
        <FolderCard tone="rose" title={<label htmlFor="caseSearch">1. Pick the case</label>}>
          <CasePicker cases={cases} value={caseId} onChange={setCaseId} />
          <Link href="/cases/new?next=post" className="mt-4 -mb-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
            <FolderPlus className="size-4" aria-hidden="true" /> Add a new case
          </Link>
        </FolderCard>
      </div>

      <FolderCard tone="sky" title={<label htmlFor="body">2. Write the update</label>}>
        <div className="grid grid-cols-2 gap-3 @md:grid-cols-3">
          {(allLines ? READY_LINES : READY_LINES.slice(0, FIRST_LINES)).map(({ label, text }) => (
            <button
              key={label}
              type="button"
              aria-pressed={body === text}
              onClick={() => setBody(text)}
              className={`min-h-16 rounded-2xl border px-3 py-3 text-center text-sm leading-snug font-medium transition-colors ${
                body === text ? "border-ink bg-ink text-white" : "border-line bg-white hover:bg-head"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-expanded={allLines}
          onClick={() => setAllLines(!allLines)}
          className="my-3 flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold"
        >
          {allLines ? "Fewer lines" : "More lines"}
          <ChevronDown className={`size-4 transition-transform ${allLines ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
        <textarea
          id="body"
          name="body"
          required
          rows={3}
          maxLength={1000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Tap a ready line or type your own"
          className={`${field} block resize-y py-4`}
        />
      </FolderCard>

      <FolderCard tone="mint" title="3. Voice note, if you want one">
        <VoiceRecorder value={voice} onChange={setVoice} onBusy={setRecording} />
      </FolderCard>

      <FolderCard tone="lilac" title={<label htmlFor="courtDate">4. Next court date, if there is one</label>}>
        <input
          id="courtDate"
          name="courtDate"
          type="date"
          min={today}
          value={courtDate}
          onChange={(e) => setCourtDate(e.target.value)}
          className={`${field} block h-13 min-w-0 appearance-none`}
        />
        {picked?.nextCourtDate && (
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {courtDate
              ? `This replaces ${formatDate(picked.nextCourtDate)}.`
              : `Now set to ${formatDate(picked.nextCourtDate)}. Leave empty to keep it.`}
          </p>
        )}
      </FolderCard>

      <FolderCard tone="rose" title="5. Files, if there are any">
        {files.length > 0 && (
          <ul className="mb-4 grid gap-3">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-3 rounded-2xl bg-canvas py-1.5 pr-1.5 pl-5 text-sm">
                <Paperclip className="size-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles(files.filter((_, n) => n !== i))}
                  className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-head"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className={`${lightPill} w-full cursor-pointer border-dashed border-neutral-400 focus-within:outline-2`}>
          <Paperclip className="size-4" aria-hidden="true" /> {files.length ? "Add another file" : "Add a file"}
          <input
            type="file"
            name="files"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              const added = Array.from(e.target.files ?? []);
              setFiles((all) => [...all, ...added]);
              e.target.value = "";
            }}
          />
        </label>
        <p className={`mt-4 text-sm leading-relaxed ${fileProblem ? "font-medium text-danger" : "text-muted"}`} aria-live="polite">
          {fileProblem ?? "PDF, Word or photos. Up to 4 MB in total."}
        </p>
      </FolderCard>

      <p className="text-sm leading-relaxed text-muted">
        <span className="mb-3 block font-semibold text-ink">
          This update uses {cost} credits. You have {count(creditsLeft)} left.
          {over > 0 && <span className="block text-danger">You need {over} more. Delete the voice note, or buy credits on the Credits page.</span>}
        </span>
        Message to {picked?.clientName ?? "your client"}: {messageText(firmName, courtDate !== "" && courtDate !== picked?.nextCourtDate)}
      </p>

      <FormError>{state.status === "error" ? state.message : undefined}</FormError>

      <button type="submit" disabled={pending || recording || fileProblem !== null || over > 0} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Sending" : recording ? "Stop recording first" : "Send"} <Send className="size-4" aria-hidden="true" />
      </button>
    </form>
  );
}
