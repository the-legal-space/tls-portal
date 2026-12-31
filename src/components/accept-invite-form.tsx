"use client";

import { ArrowRight } from "lucide-react";
import { useActionState } from "react";
import { acceptInvite, type FormState } from "@/lib/account-actions";
import { safely } from "@/lib/safely";
import { ActionForm, PasswordField } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill } from "./ui";

export function AcceptInviteForm({ token, email, hasAccount }: { token: string; email: string; hasAccount: boolean }) {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(acceptInvite(token, previous, form)), {});
  return (
    <ActionForm act={act} className="grid gap-6">
      <div>
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" type="email" readOnly value={email} autoComplete="username" className={`${field} h-13 text-muted`} />
      </div>
      {!hasAccount && (
        <div>
          <label htmlFor="name" className={label}>Full name</label>
          <input id="name" name="name" required maxLength={120} autoComplete="name" className={`${field} h-13`} />
        </div>
      )}
      <PasswordField isNew={!hasAccount} title={hasAccount ? "Your password" : "Choose a password"} />
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Please wait" : "Join the team"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}
