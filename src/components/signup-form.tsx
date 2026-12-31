"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";
import { signUp, type FormState } from "@/lib/account-actions";
import { safely } from "@/lib/safely";
import { ActionForm, PasswordField } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill, FolderCard } from "./ui";

const input = `${field} h-13`;

export function SignUpForm() {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(signUp(previous, form)), {});
  const [solo, setSolo] = useState(false);
  return (
    <ActionForm act={act} className="grid gap-6">
      <fieldset className="grid grid-cols-2 gap-1 rounded-full bg-ink p-1">
        <legend className="sr-only">Who is this for?</legend>
        {[{ value: "firm", text: "Law firm", on: !solo }, { value: "solo", text: "I work alone", on: solo }].map((k) => (
          <label
            key={k.value}
            className={`grid min-h-11 cursor-pointer place-items-center rounded-full px-2 text-sm font-semibold focus-within:outline-2 focus-within:outline-offset-2 ${k.on ? "bg-white" : "text-white"}`}
          >
            <input type="radio" name="kind" value={k.value} checked={k.on} onChange={() => setSolo(k.value === "solo")} className="sr-only" />
            {k.text}
          </label>
        ))}
      </fieldset>

      <FolderCard tone="rose" title={solo ? "1. Your practice" : "1. Your firm"}>
        <div className="grid gap-6">
          {!solo && (
            <>
              <div>
                <label htmlFor="firmName" className={label}>Name of firm</label>
                <input id="firmName" name="firmName" required maxLength={120} autoComplete="organization" className={input} />
              </div>
              <div>
                <label htmlFor="cac" className={label}>CAC registration number</label>
                <input id="cac" name="cac" required minLength={4} maxLength={30} autoComplete="off" className={input} />
              </div>
            </>
          )}
          <div>
            <label htmlFor="enrolment" className={label}>Your Supreme Court enrolment number</label>
            <input id="enrolment" name="enrolment" required minLength={4} maxLength={30} autoComplete="off" className={input} />
          </div>
        </div>
      </FolderCard>

      <FolderCard tone="sky" title="2. You">
        <div className="grid gap-6">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" name="name" required maxLength={120} autoComplete="name" className={input} />
          </div>
          <div>
            <label htmlFor="phone" className={label}>Phone number</label>
            <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="0803 123 4567" className={input} />
          </div>
          <div>
            <label htmlFor="email" className={label}>Email</label>
            <input id="email" name="email" type="email" required autoComplete="username" className={input} />
          </div>
          <PasswordField isNew />
        </div>
      </FolderCard>

      <p className="text-sm leading-relaxed text-muted">We check every firm and lawyer before they can use the portal. This keeps client information safe.</p>
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Please wait" : "Send for approval"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}
