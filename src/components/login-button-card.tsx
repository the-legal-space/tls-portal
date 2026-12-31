"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { textOn } from "@/lib/colour";
import { label } from "./fields";
import { darkPill, FolderCard, lightPill } from "./ui";

/** The code for the firm's website, and the plain link for firms with none. */
export function LoginButtonCard({ code, link, colour, testing }: { code: string; link: string; colour: string; testing: boolean }) {
  return (
    <FolderCard tone="mint" title="Client Login button">
      <p className="text-sm leading-relaxed text-muted">
        Put this button on your website. Clients tap it, enter their phone number and see their case.
      </p>
      <div className="mt-6 grid place-items-center rounded-2xl border border-line bg-canvas px-5 py-8">
        <a
          href={link} target="_blank" rel="noopener"
          className="inline-block rounded-full px-7 py-3.5 text-base leading-tight font-semibold"
          style={{ background: colour, color: textOn(colour) }}
        >
          Client Login
        </a>
      </div>
      <div className="mt-6 grid gap-8 @2xl:grid-cols-2">
        <CopyBox title="Code for your website" text={code} button="Copy code" dark note="Paste it where you want the button. If someone else runs your website, send it to them. If you change your colour, copy it again." />
        <CopyBox title="No website? Use this link" text={link} button="Copy link" note="Put it in your WhatsApp profile, your emails or on your letterhead." />
      </div>
      {testing && (
        <p className="mt-6 border-t border-line pt-6 text-sm leading-relaxed text-muted">
          Test mode. The web address will change once the domain is bought, so do not put this on a real website yet.
        </p>
      )}
    </FolderCard>
  );
}

function CopyBox({ title, text, button, note, dark = false }: { title: string; text: string; button: string; note: string; dark?: boolean }) {
  const [said, setSaid] = useState<"" | "copied" | "failed">("");
  return (
    <div className="flex min-w-0 flex-col">
      <p className={label}>{title}</p>
      <code className="block max-h-40 flex-1 overflow-y-auto rounded-2xl bg-head p-5 text-xs leading-relaxed break-all select-all">{text}</code>
      <button
        type="button"
        onClick={() => {
          const copy = navigator.clipboard?.writeText(text) ?? Promise.reject();
          copy.then(() => setSaid("copied"), () => setSaid("failed"));
        }}
        className={`${dark ? darkPill : lightPill} mt-4 w-full`}
      >
        <span role="status">{said === "copied" ? "Copied" : button}</span>
        {said === "copied" ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
      </button>
      {said === "failed" && <p role="alert" className="mt-3 text-sm font-medium text-danger">We could not copy it. Press and hold the text above to copy it.</p>}
      <p className="mt-3 text-sm leading-relaxed text-muted">{note}</p>
    </div>
  );
}
