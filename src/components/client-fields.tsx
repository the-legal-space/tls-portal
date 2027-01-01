"use client";

import Link from "next/link";
import type { CreateState } from "@/lib/actions";
import { showPhone } from "@/lib/phone";
import { field, label } from "./fields";

/** A new client's name, number and the tick that they agreed to get messages. */
export function ClientFields() {
  return (
    <>
      <div className="grid gap-6 @md:grid-cols-2">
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
        The client agreed to get messages about their case by WhatsApp or SMS.
      </label>
    </>
  );
}

/** What went wrong, and the client who is already saved, so nobody is added twice. */
export function CreateProblem({ state }: { state: CreateState }) {
  if (state.status !== "error") return null;
  const { message, match, askIfOther } = state;
  return (
    <div role="alert" className="rounded-2xl bg-rose px-5 py-4 text-sm leading-relaxed font-medium [overflow-wrap:anywhere]">
      <p>{message}</p>
      {match && (
        <p className="mt-1">
          <Link href={`/clients/${match.id}`} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Open {match.name}, {showPhone(match.phone)}
          </Link>
        </p>
      )}
      {askIfOther && (
        <label className="mt-2 flex cursor-pointer items-start gap-3 border-t border-ink/10 pt-4">
          <input type="checkbox" name="other" value="yes" className="mt-0.5 size-5 shrink-0 accent-ink" />
          This is another person with the same name. Tick this, then save again.
        </label>
      )}
    </div>
  );
}
