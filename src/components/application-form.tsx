"use client";

import { Check } from "lucide-react";
import { useActionState } from "react";
import { decideFirm, type FormState } from "@/lib/account-actions";
import type { FirmKind } from "@/lib/types";
import { ActionForm } from "./action-form";
import { field, FormError } from "./fields";
import { darkPill, lightPill } from "./ui";

export function ApplicationForm({ firmId, kind }: { firmId: string; kind: FirmKind }) {
  const [state, act, pending] = useActionState<FormState, FormData>(
    (previous, form) =>
      decideFirm(firmId, previous, form).catch(() => ({ error: "We could not save this. Check your internet and try again." })),
    {},
  );
  const checks = [
    ...(kind === "firm" ? [{ value: "cac", text: "The CAC number is real and matches the firm's name." }] : []),
    { value: "enrolment", text: "The enrolment number is real and matches the lawyer's name." },
    { value: "call", text: "I called a number I found myself, and they confirmed this sign up." },
  ];
  return (
    <div className="mt-6 border-t border-line pt-6">
      <ActionForm act={act} className="grid gap-3">
        <input type="hidden" name="decision" value="approve" />
        {checks.map((c) => (
          <label key={c.value} className="flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-5 text-sm leading-relaxed">
            <input type="checkbox" name="check" value={c.value} required className="mt-0.5 size-5 shrink-0 accent-ink" />
            {c.text}
          </label>
        ))}
        <button type="submit" disabled={pending} className={`${darkPill} mt-3 w-full`}>
          Approve <Check className="size-4" aria-hidden="true" />
        </button>
      </ActionForm>
      <details className="mt-3">
        <summary className={`${lightPill} w-full list-none`}>Turn down</summary>
        <ActionForm act={act} className="mt-6 grid gap-3">
          <input type="hidden" name="decision" value="decline" />
          <label htmlFor={`reason-${firmId}`} className="text-sm font-semibold">Reason. They will see this.</label>
          <textarea id={`reason-${firmId}`} name="reason" required rows={2} maxLength={300} className={`${field} block py-4`} />
          <button type="submit" disabled={pending} className={`${lightPill} w-full`}>Send this and turn down</button>
        </ActionForm>
      </details>
      <div className="mt-4 empty:hidden"><FormError>{state.error}</FormError></div>
    </div>
  );
}
