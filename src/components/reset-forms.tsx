"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/lib/account-actions";
import { askForReset, resetPassword, type ForgotState } from "@/lib/reset-actions";
import { safely } from "@/lib/safely";
import { ActionForm, PasswordField } from "./action-form";
import { field, FormDone, FormError, label } from "./fields";
import { darkPill, noteBox } from "./ui";

export function ForgotForm() {
  const [state, act, pending] = useActionState<ForgotState, FormData>((previous, form) => safely(askForReset(previous, form)), {});
  return (
    <ActionForm act={act} className="grid gap-6">
      <div>
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required className={`${field} h-13`} />
      </div>
      <FormError>{state.error}</FormError>
      <FormDone>{state.done}</FormDone>
      {state.testLink && (
        <p className={noteBox}>
          Test mode. No email is sent.{" "}
          <Link href={state.testLink} prefetch={false} className="font-semibold underline underline-offset-2">Open the link</Link>
        </p>
      )}
      <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Please wait" : "Send me a link"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(resetPassword(token, previous, form)), {});
  return (
    <ActionForm act={act} className="grid gap-6">
      <PasswordField isNew title="New password" />
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Saving" : "Save password"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}
