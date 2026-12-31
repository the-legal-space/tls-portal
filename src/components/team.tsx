"use client";

import { Check, UserMinus, UserPlus } from "lucide-react";
import { useActionState, useRef, useState, useTransition } from "react";
import {
  cancelInvite, confirmTeam, inviteLawyer, removeMember, restoreMember, type FormState,
} from "@/lib/account-actions";
import { agoLabel, formatDate, formatTime } from "@/lib/dates";
import { ROLE_LABELS, type TeamInvite, type TeamMember } from "@/lib/types";
import { ActionForm } from "./action-form";
import { field, FormDone, FormError, label } from "./fields";
import { darkPill, Detail, FolderCard, lightPill, type Tone } from "./ui";

const FAILED = "We could not save this. Check your internet and try again.";

/** Runs one action and keeps its error. */
function useRun() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const run = (action: () => Promise<FormState>, after?: () => void) =>
    start(async () => {
      const result = await action().catch((): FormState => ({ error: FAILED }));
      setError(result.error);
      if (!result.error) after?.();
    });
  return { pending, error, run };
}

export function TeamCheck() {
  const { pending, error, run } = useRun();
  return (
    <div className="mb-6">
      <FolderCard tone="lilac" title="Monthly check">
        <div className="flex flex-col gap-6 @2xl:flex-row @2xl:items-center @2xl:justify-between">
          <div>
            <p className="text-lg leading-snug font-semibold">Do all these people still work here?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Remove anyone who has left. We ask this once a month to keep your clients safe.
            </p>
            {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
          </div>
          <button type="button" disabled={pending} onClick={() => run(confirmTeam)} className={`${darkPill} shrink-0`}>
            Yes, all of them <Check className="size-4" aria-hidden="true" />
          </button>
        </div>
      </FolderCard>
    </div>
  );
}

export function InviteForm({ days }: { days: number }) {
  const [state, act, pending] = useActionState<FormState & { round?: number }, FormData>(async (previous, form) => {
    const result = await inviteLawyer(previous, form).catch((): FormState => ({ error: FAILED }));
    // A new round clears the form, but only when the invite worked.
    return { ...result, round: (previous.round ?? 0) + (result.done ? 1 : 0) };
  }, {});
  return (
    <FolderCard tone="sky" title="Invite a lawyer">
      <ActionForm key={state.round ?? 0} act={act} className="grid gap-6">
        <div>
          <label htmlFor="email" className={label}>Their email</label>
          <input id="email" name="email" type="email" required autoComplete="off" className={`${field} h-13`} />
        </div>
        <fieldset className="grid gap-3">
          <legend className={label}>What can they do?</legend>
          {[
            { value: "lawyer", title: "Lawyer", note: "Sees and updates the firm's cases." },
            { value: "admin", title: "Admin", note: "The same, and can invite and remove people." },
          ].map((r) => (
            <label key={r.value} className="flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-5 text-sm leading-relaxed">
              <input type="radio" name="role" value={r.value} defaultChecked={r.value === "lawyer"} className="mt-0.5 size-5 shrink-0 accent-ink" />
              <span><span className="block font-semibold">{r.title}</span><span className="text-muted">{r.note}</span></span>
            </label>
          ))}
        </fieldset>
        <FormError>{state.error}</FormError>
        <FormDone>{state.done}</FormDone>
        <button type="submit" disabled={pending} className={`${darkPill} w-full`}>
          {pending ? "Please wait" : "Send invite"} <UserPlus className="size-4" aria-hidden="true" />
        </button>
        <p className="text-sm leading-relaxed text-muted">The invite works once, only for that email, for {days} days.</p>
      </ActionForm>
    </FolderCard>
  );
}

export function InviteList({ invites }: { invites: TeamInvite[] }) {
  const { pending, error, run } = useRun();
  return (
    <FolderCard tone="mint" title="Waiting to join">
      <ul className="-my-6 divide-y divide-line">
        {invites.map((i) => (
          <li key={i.id} className="py-6">
            <p className="font-semibold [overflow-wrap:anywhere]">{i.email}</p>
            <p className="mt-1 text-sm text-muted">{ROLE_LABELS[i.role]}. Ends {formatDate(i.expiresAt)}.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <a href={i.link} target="_blank" className={`${lightPill} px-3`}>Open<span className="sr-only"> invite for {i.email}</span></a>
              <button type="button" disabled={pending} onClick={() => run(() => cancelInvite(i.id))} className={`${lightPill} px-3`}>
                Cancel<span className="sr-only"> invite for {i.email}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-6 text-sm font-medium text-danger">{error}</p>}
      <p className="mt-6 border-t border-line pt-6 text-sm leading-relaxed text-muted">
        Test mode. No email is sent. Tap Open to see the invite.
      </p>
    </FolderCard>
  );
}

export function MemberCard({ member }: { member: TeamMember }) {
  const { pending, error, run } = useRun();
  const dialog = useRef<HTMLDialogElement>(null);
  const paused = member.state === "paused";
  const tone: Tone = paused ? "rose" : member.role === "admin" ? "sky" : "lilac";
  return (
    <li className="min-w-0">
      <FolderCard fill tone={tone} title={paused ? "Paused" : ROLE_LABELS[member.role]} side={member.isYou && "You"}>
        <div className="grid gap-6 @md:grid-cols-2">
          <div className="min-w-0">
            <p className="text-lg leading-snug font-semibold break-words">{member.name}</p>
            <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">{member.email}</p>
          </div>
          <dl>
            <Detail label="Last login">
              {member.lastLoginAt ? agoLabel(member.lastLoginAt) : "Not yet"}
              {member.lastLoginAt && (
                <span className="mt-0.5 block font-normal text-muted">
                  {formatDate(member.lastLoginAt)}, {formatTime(member.lastLoginAt)}
                </span>
              )}
            </Detail>
          </dl>
        </div>
        {error && <p role="alert" className="mt-5 text-sm font-medium text-danger">{error}</p>}
        {!member.isYou && (
          <div className="mt-auto pt-6">
            <div className="flex gap-3 border-t border-line pt-6 @md:justify-end @md:[&>button]:flex-none @md:[&>button]:px-5">
              {paused && (
                <button type="button" disabled={pending} onClick={() => run(() => restoreMember(member.userId))} className={`${darkPill} flex-1 px-3`}>
                  Let back in
                </button>
              )}
              <button type="button" disabled={pending} onClick={() => dialog.current?.showModal()} className={`${lightPill} flex-1 px-3`}>
                Remove <UserMinus className="size-4 max-[359px]:hidden" aria-hidden="true" />
                <span className="sr-only">{member.name}</span>
              </button>
            </div>
          </div>
        )}
      </FolderCard>
      <dialog
        ref={dialog}
        aria-labelledby={`remove-${member.userId}`}
        className="m-auto w-[calc(100%-3rem)] max-w-sm rounded-card bg-white p-6 text-ink backdrop:bg-black/40"
      >
        <h2 id={`remove-${member.userId}`} className="text-lg font-semibold break-words">Remove {member.name}?</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          They lose access at once, on every phone and computer. Their past updates stay with your firm. To bring them back, send a new invite.
        </p>
        <div className="mt-6 grid gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              dialog.current?.close();
              run(() => removeMember(member.userId));
            }}
            className={`${darkPill} w-full`}
          >
            Yes, remove
          </button>
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className={`${lightPill} w-full`}>Keep them</button>
        </div>
      </dialog>
    </li>
  );
}
