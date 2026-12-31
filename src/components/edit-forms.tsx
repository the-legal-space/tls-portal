"use client";

import { Check, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import type { FormState } from "@/lib/account-actions";
import { editCase, editUpdate } from "@/lib/edit-actions";
import { showPhone, toNigerianPhone } from "@/lib/phone";
import { safely } from "@/lib/safely";
import { ActionForm } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill, FolderCard, lightPill } from "./ui";

export function EditCaseForm({ found }: {
  found: { id: string; title: string; clientName: string; clientPhone: string; otherCases: number };
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(showPhone(found.clientPhone));
  const typed = toNigerianPhone(phone);
  const newPhone = typed !== null && typed !== found.clientPhone;
  const [state, act, pending] = useActionState<FormState, FormData>(async (previous, form) => {
    const result: FormState = await safely(editCase(found.id, previous, form));
    if (result.done) startTransition(() => router.replace(`/cases/${found.id}`));
    return result;
  }, {});
  const busy = pending || state.done !== undefined;

  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="sky" title={<label htmlFor="title">Case name</label>}>
        <input id="title" name="title" required maxLength={200} autoComplete="off" defaultValue={found.title} className={`${field} h-13`} />
      </FolderCard>
      <FolderCard tone="rose" title="The client">
        <div className="grid gap-6 @md:grid-cols-2">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" name="name" required maxLength={120} autoComplete="off" defaultValue={found.clientName} className={`${field} h-13`} />
          </div>
          <div>
            <label htmlFor="phone" className={label}>Phone number</label>
            <input
              id="phone" name="phone" type="tel" inputMode="tel" required autoComplete="off"
              value={phone} onChange={(e) => setPhone(e.target.value)} className={`${field} h-13`}
            />
          </div>
        </div>
        {found.otherCases > 0 && (
          <p className="mt-6 text-sm leading-relaxed text-muted">
            This client has {found.otherCases === 1 ? "1 other case" : `${found.otherCases} other cases`} with you. A new name or number changes there too.
          </p>
        )}
        {newPhone && (
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl bg-rose p-5 text-sm leading-relaxed">
            <input type="checkbox" name="consent" value="yes" required className="mt-0.5 size-5 shrink-0 accent-ink" />
            <span>
              {showPhone(typed)} belongs to this client, and they agreed to get messages on it. This number will open their cases. The old number will stop working.
            </span>
          </label>
        )}
      </FolderCard>
      <FormError>{state.error}</FormError>
      <div className="grid gap-3 sm:grid-cols-2">
        <button type="submit" disabled={busy} className={`${darkPill} min-h-13 w-full text-base sm:order-2`}>
          {busy ? "Saving" : "Save changes"} <Check className="size-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => router.push(`/cases/${found.id}`)} className={`${lightPill} min-h-13 w-full text-base`}>Cancel</button>
      </div>
    </ActionForm>
  );
}

/** The words of an update, which turn into a small form when the lawyer taps Edit. */
export function UpdateBody({ id, body, canEdit, children }: { id: string; body: string; canEdit: boolean; /** Sits beside Edit. */ children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, act, pending] = useActionState<FormState, FormData>(async (previous, form) => {
    const result: FormState = await safely(editUpdate(id, previous, form));
    if (result.done) setOpen(false);
    return result;
  }, {});

  if (!open) {
    return (
      <>
        <p className="mt-3 leading-relaxed break-words whitespace-pre-line">{body}</p>
        {canEdit && (
          <div className="mt-1 flex flex-wrap items-center gap-x-6">
            <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
              <Pencil className="size-3.5" aria-hidden="true" /> Edit<span className="sr-only"> this update</span>
            </button>
            {children}
          </div>
        )}
      </>
    );
  }
  return (
    <ActionForm act={act} className="mt-4 grid gap-4">
      <div>
        <label htmlFor={`body-${id}`} className={label}>Change the words</label>
        <textarea id={`body-${id}`} name="body" required autoFocus rows={4} maxLength={1000} defaultValue={body} className={`${field} block resize-y py-4`} />
        <p className="mt-3 text-sm leading-relaxed text-muted">Your client sees the new words, marked as edited. They do not get a new message.</p>
      </div>
      <FormError>{state.error}</FormError>
      <div className="grid grid-cols-2 gap-3 sm:flex">
        <button type="submit" disabled={pending} className={darkPill}>{pending ? "Saving" : "Save"}</button>
        <button type="button" disabled={pending} onClick={() => setOpen(false)} className={lightPill}>Cancel</button>
      </div>
    </ActionForm>
  );
}
