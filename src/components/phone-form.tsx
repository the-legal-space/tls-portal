"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { askForCode, type CodeState } from "@/lib/client-actions";
import { safely } from "@/lib/safely";
import { ActionForm } from "./action-form";
import { field, FormError, label } from "./fields";
import { darkPill, lightPill } from "./ui";

export function PhoneForm({ sample, firm = null }: { sample: string; firm?: string | null }) {
  const [state, act, pending] = useActionState<CodeState, FormData>((previous, form) => safely(askForCode(previous, form)), {});
  return (
    <>
    <ActionForm act={act} className="grid gap-6">
      {firm && <input type="hidden" name="firm" value={firm} />}
      <div>
        <label htmlFor="phone" className={label}>Phone number</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          placeholder={sample}
          className={`${field} h-13`}
        />
        <p className="mt-3 text-sm leading-relaxed text-muted">Use the number you gave your law firm.</p>
      </div>
      <FormError>{state.error}</FormError>
      <button type="submit" disabled={pending} className={`${darkPill} min-h-13 w-full text-base`}>
        {pending ? "Please wait" : "Send me a code"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
    {/* Lawyers open their firm's page too. The firm goes along, so "I am a client" comes back here. */}
    <Link href={firm ? `/login?firm=${firm}` : "/login"} className={`${lightPill} mt-3 min-h-13 w-full text-base`}>I am a lawyer</Link>
    </>
  );
}
