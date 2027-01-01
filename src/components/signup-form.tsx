"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { signUp, type FormState } from "@/lib/account-actions";
import { safely } from "@/lib/safely";
import { ActionForm, PasswordField } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill, lightPill } from "./ui";

const input = `${field} h-13`;

export function SignUpForm() {
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => safely(signUp(previous, form)), {});
  const [solo, setSolo] = useState(false);
  const [step, setStep] = useState(1);
  const parts = useRef<(HTMLDivElement | null)[]>([]);

  /** Both parts stay on the page, so nothing typed is lost when moving between them. */
  function next() {
    const inputs = [...(parts.current[0]?.querySelectorAll("input") ?? [])];
    if (inputs.every((i) => i.reportValidity())) show(2);
  }
  function show(to: number) {
    flushSync(() => setStep(to));
    parts.current[to - 1]?.querySelector<HTMLInputElement>("input:not([type=radio])")?.focus();
  }

  return (
    <ActionForm act={act} className="grid gap-6">
      <div role="status" className="text-sm font-semibold">
        <div aria-hidden="true" className="mb-3 grid grid-cols-2 gap-2">
          <span className="h-1 rounded-full bg-ink" />
          <span className={`h-1 rounded-full ${step === 2 ? "bg-ink" : "bg-tab"}`} />
        </div>
        {step === 2 ? "Step 2 of 2: You" : solo ? "Step 1 of 2: Your practice" : "Step 1 of 2: Your firm"}
      </div>

      <div
        ref={(el) => { parts.current[0] = el; }}
        hidden={step !== 1}
        onKeyDown={(e) => { if (e.key === "Enter" && e.target instanceof HTMLInputElement) { e.preventDefault(); next(); } }}
        className={step === 1 ? "grid gap-6" : ""}
      >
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
        <button type="button" onClick={next} className={`${darkPill} min-h-13 w-full text-base`}>
          Continue <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div ref={(el) => { parts.current[1] = el; }} hidden={step !== 2} className={step === 2 ? "grid gap-6" : ""}>
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" name="name" required maxLength={120} autoComplete="name" className={input} />
          </div>
          <div>
            <label htmlFor="phone" className={label}>Phone number</label>
            <input id="phone" name="phone" type="tel" required autoComplete="tel" placeholder="0803 123 4567" className={input} />
          </div>
        </div>
        <div>
          <label htmlFor="email" className={label}>Email</label>
          <input id="email" name="email" type="email" required autoComplete="username" className={input} />
        </div>
        <PasswordField isNew />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" name="terms" value="yes" required className="size-5 shrink-0 accent-ink" />
          <span>I agree to the <a href="/terms" target="_blank" className="font-semibold">Terms</a></span>
        </label>
        <p className="text-sm leading-relaxed text-muted">We check every firm and lawyer before they can use the portal. This keeps client information safe.</p>
        <FormError>{state.error}</FormError>
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <button type="button" onClick={() => show(1)} className={`${lightPill} min-h-13`}>
            <ArrowLeft className="size-4" aria-hidden="true" /> Back
          </button>
          <button type="submit" disabled={pending} className={`${darkPill} min-h-13 text-base`}>
            {pending ? "Please wait" : "Send for approval"}
          </button>
        </div>
      </div>
    </ActionForm>
  );
}
