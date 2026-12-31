"use client";

import { Check, Pencil } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type ReactNode } from "react";
import type { FormState } from "@/lib/account-actions";
import { editCase, editClient, editUpdate } from "@/lib/edit-actions";
import { showPhone, toNigerianPhone } from "@/lib/phone";
import { safely } from "@/lib/safely";
import { ActionForm } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill, FolderCard, lightPill } from "./ui";

/** Saves, then goes back to the page it came from. */
function useSave(action: (previous: FormState, form: FormData) => Promise<FormState>, back: string) {
  const router = useRouter();
  const [state, act, pending] = useActionState<FormState, FormData>(async (previous, form) => {
    const result: FormState = await safely(action(previous, form));
    if (result.done) startTransition(() => router.replace(back));
    return result;
  }, {});
  return { act, error: state.error, busy: pending || state.done !== undefined };
}

function SaveOrCancel({ busy, back }: { busy: boolean; back: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <button type="submit" disabled={busy} className={`${darkPill} min-h-13 w-full text-base sm:order-2`}>
        {busy ? "Saving" : "Save changes"} <Check className="size-4" aria-hidden="true" />
      </button>
      <Link href={back} className={`${lightPill} min-h-13 w-full text-base`}>Cancel</Link>
    </div>
  );
}

export function EditCaseForm({ found }: { found: { id: string; title: string; clientId: string; clientName: string } }) {
  const back = `/cases/${found.id}`;
  const { act, error, busy } = useSave(editCase.bind(null, found.id), back);
  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="sky" title={<label htmlFor="title">Case name</label>}>
        <input id="title" name="title" required maxLength={200} autoComplete="off" defaultValue={found.title} className={`${field} h-13`} />
        <p className="mt-6 text-sm leading-relaxed text-muted">
          Wrong name or number for {found.clientName}?{" "}
          <Link href={`/clients/${found.clientId}/edit`} className="font-semibold text-ink underline underline-offset-4">Edit the client</Link>
        </p>
      </FolderCard>
      <FormError>{error}</FormError>
      <SaveOrCancel busy={busy} back={back} />
    </ActionForm>
  );
}

export function EditClientForm({ client }: { client: { id: string; name: string; phone: string; cases: number } }) {
  const back = `/clients/${client.id}`;
  const { act, error, busy } = useSave(editClient.bind(null, client.id), back);
  const [phone, setPhone] = useState(showPhone(client.phone));
  const typed = toNigerianPhone(phone);
  const newPhone = typed !== null && typed !== client.phone;
  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="rose" title="Client details">
        <div className="grid gap-6 @md:grid-cols-2">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" name="name" required maxLength={120} autoComplete="off" defaultValue={client.name} className={`${field} h-13`} />
          </div>
          <div>
            <label htmlFor="phone" className={label}>Phone number</label>
            <input
              id="phone" name="phone" type="tel" inputMode="tel" required autoComplete="off"
              value={phone} onChange={(e) => setPhone(e.target.value)} className={`${field} h-13`}
            />
          </div>
        </div>
        {client.cases > 1 && (
          <p className="mt-6 text-sm leading-relaxed text-muted">
            This client has {client.cases} cases with you. A new name or number changes on all of them.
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
      <FormError>{error}</FormError>
      <SaveOrCancel busy={busy} back={back} />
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
