"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState } from "react";
import { createCase, type CreateState } from "@/lib/actions";
import { field, FormError, label } from "./fields";
import { darkPill, FolderCard } from "./ui";

export function NewCaseForm({ thenPost }: { thenPost: boolean }) {
  const router = useRouter();
  const [state, send, pending] = useActionState<CreateState, FormData>(async (previous, form) => {
    try {
      const result = await createCase(previous, form);
      if (result.status === "created") {
        startTransition(() => router.replace(thenPost ? `/post?case=${result.caseId}` : `/cases/${result.caseId}`));
      }
      return result;
    } catch {
      return { status: "error", message: "We could not save this. Check your internet and try again." };
    }
  }, { status: "idle" });
  const busy = pending || state.status === "created";

  return (
    <form
      action={send}
      onSubmit={(e) => {
        // Send it ourselves, because React clears the form after an action, even on an error.
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => send(form));
      }}
      className="grid gap-6"
    >
      <FolderCard tone="rose" title="1. The client">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" name="name" required maxLength={120} autoComplete="off" className={`${field} h-13`} />
          </div>
          <div>
            <label htmlFor="phone" className={label}>Phone number</label>
            <input id="phone" name="phone" type="tel" inputMode="tel" required autoComplete="off" placeholder="0803 123 4567" className={`${field} h-13`} />
          </div>
        </div>
        <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-5 text-sm leading-relaxed">
          <input type="checkbox" name="consent" value="yes" required className="mt-0.5 size-5 shrink-0 accent-ink" />
          The client agreed to get WhatsApp messages about their case.
        </label>
      </FolderCard>

      <FolderCard tone="sky" title={<label htmlFor="title">2. The case name</label>}>
        <input id="title" name="title" required maxLength={200} autoComplete="off" placeholder="Okafor v. Zenith Homes Ltd" className={`${field} h-13`} />
      </FolderCard>

      <FormError>{state.status === "error" ? state.message : undefined}</FormError>
      <button type="submit" disabled={busy} className={`${darkPill} min-h-13 w-full text-base`}>
        {busy ? "Saving" : "Save case"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </form>
  );
}
