"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import { checkCode, openLink, resendCode, type CodeState } from "@/lib/client-actions";
import { safely } from "@/lib/safely";
import { darkPill, lightPill } from "./ui";

export function CodeForm({ linkId, sample, changeAt }: {
  linkId: string | null; sample: string;
  /** Only for someone who typed their number. A link in a message belongs to one number. */
  changeAt?: string;
}) {
  const [code, setCode] = useState("");
  const [state, act, pending] = useActionState<CodeState, FormData | "resend" | "open">(
    (previous, input) => safely(input === "open" ? openLink(linkId!) : input === "resend" ? resendCode(linkId) : checkCode(linkId, previous, input)),
    {},
  );

  // Someone who tapped a link in a message has not asked for a code yet, so ask for them.
  useEffect(() => {
    if (linkId !== null) startTransition(() => act("open"));
  }, [linkId, act]);

  return (
    <form
      // Early taps on slow phones are held by React and sent once the page is ready.
      // Without this the browser would put the form text in the web address.
      action={act}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => act(form));
      }}
    >
      <label htmlFor="code" className="sr-only">6 number code</label>
      {/* One input, so the phone can fill the code in from the SMS and paste works. */}
      <input
        id="code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        placeholder={sample}
        aria-invalid={Boolean(state.error)}
        aria-describedby="code-message"
        className="h-16 w-full rounded-2xl border border-line bg-canvas text-center text-3xl font-bold tracking-[0.3em] tabular-nums outline-none placeholder:text-neutral-300 focus:border-ink focus:bg-white aria-invalid:border-danger"
      />
      <p
        id="code-message"
        aria-live="polite"
        className={`mt-4 min-h-5 text-center text-sm ${state.error ? "font-medium text-danger" : "text-muted"}`}
      >
        {state.error ?? state.notice ?? "The code works for 5 minutes."}
      </p>
      <button type="submit" disabled={pending} className={`${darkPill} mt-5 min-h-13 w-full text-base`}>
        {pending ? "Please wait" : "See my case"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
      <div className="mt-3 flex gap-3">
        <button type="button" disabled={pending} onClick={() => startTransition(() => act("resend"))} className={`${lightPill} min-h-13 flex-1 whitespace-nowrap`}>
          New code
        </button>
        {changeAt && <Link href={changeAt} className={`${lightPill} min-h-13 flex-1 whitespace-nowrap`}>Change number</Link>}
      </div>
    </form>
  );
}
