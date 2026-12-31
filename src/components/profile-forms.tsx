"use client";

import { Check, KeyRound, Smartphone } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import type { FormState } from "@/lib/account-actions";
import { safely } from "@/lib/safely";
import { changePassword, logOutOthers, saveName } from "@/lib/settings-actions";
import { ActionForm, PasswordField } from "./action-form";
import { field, FormDone, FormError, label } from "./fields";
import { darkPill, FolderCard, lightPill } from "./ui";

export function NameForm({ name }: { name: string }) {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(saveName(previous, form)), {});
  return (
    <ActionForm act={act} className="grid gap-6">
      <div>
        <label htmlFor="name" className={label}>Full name</label>
        <input id="name" name="name" required maxLength={120} autoComplete="name" defaultValue={name} className={`${field} h-13`} />
      </div>
      <FormError>{state.error}</FormError>
      <FormDone>{state.done}</FormDone>
      <button type="submit" disabled={pending} className={`${darkPill} w-full sm:w-auto sm:justify-self-start`}>
        {pending ? "Saving" : "Save name"} <Check className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}

export function PasswordForm() {
  const [state, act, pending] = useActionState<FormState & { round?: number }, FormData>(async (previous, form) => {
    const result: FormState = await safely(changePassword(previous, form));
    // A new round clears the boxes, but only when it worked.
    return { ...result, round: (previous.round ?? 0) + (result.done ? 1 : 0) };
  }, {});
  return (
    <FolderCard tone="lilac" title="Password">
      <ActionForm key={state.round ?? 0} act={act} className="grid gap-6">
        <PasswordField title="Current password" />
        <PasswordField isNew name="newPassword" title="New password" />
        <FormError>{state.error}</FormError>
        <FormDone>{state.done}</FormDone>
        <button type="submit" disabled={pending} className={`${darkPill} w-full sm:w-auto sm:justify-self-start`}>
          {pending ? "Saving" : "Change password"} <KeyRound className="size-4" aria-hidden="true" />
        </button>
      </ActionForm>
    </FolderCard>
  );
}

export function Devices({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <FolderCard tone="mint" title="Where you are logged in">
      <p className="text-lg leading-snug font-semibold">
        {count > 1 ? `${count} phones or computers` : "Only here"}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {count > 1 ? "If you do not know one of them, log out the others and change your password." : "You are not logged in anywhere else."}
      </p>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p>}
      {count > 1 && (
        <button type="button" disabled={pending} onClick={() => start(async () => setError((await safely(logOutOthers())).error))} className={`${lightPill} mt-6 w-full`}>
          {pending ? "Please wait" : "Log out the others"} <Smartphone className="size-4" aria-hidden="true" />
        </button>
      )}
    </FolderCard>
  );
}
