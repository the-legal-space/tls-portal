"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { logIn, type FormState } from "@/lib/account-actions";
import { safely } from "@/lib/safely";
import { ActionForm, PasswordField } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill } from "./ui";

/** The sample login shows as grey hints in the boxes until real logins are connected. */
export function LoginForm({ sampleEmail, samplePassword }: { sampleEmail: string; samplePassword: string }) {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(logIn(previous, form)), {});
  return (
    <ActionForm act={act} className="grid gap-5">
      <div>
        <label htmlFor="email" className={label}>Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required placeholder={sampleEmail} className={`${field} h-13`} />
      </div>
      <div>
        <PasswordField placeholder={samplePassword} />
        <Link href="/forgot" className="mt-1 ml-auto flex min-h-11 w-fit items-center text-sm font-semibold">Forgot password?</Link>
      </div>
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Please wait" : "Log in"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}
