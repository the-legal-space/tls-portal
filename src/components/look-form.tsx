"use client";

import { Check, ImageUp, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import type { FormState } from "@/lib/account-actions";
import { LOGO_ACCEPT, MAX_LOGO_BYTES } from "@/lib/images";
import { safely } from "@/lib/safely";
import { saveLook } from "@/lib/settings-actions";
import type { Firm } from "@/lib/types";
import { ActionForm } from "./action-form";
import { FormDone, FormError, label } from "./fields";
import { FirmBadge, FirmStripe } from "./firm-badge";
import { darkPill, FolderCard, lightPill } from "./ui";

const COLOURS = [
  ["#1A56DB", "Blue"], ["#0F766E", "Teal"], ["#166534", "Green"], ["#7A1F2B", "Wine"],
  ["#6B21A8", "Purple"], ["#B45309", "Amber"], ["#080808", "Black"],
];

/** The logo and colour, beside a small copy of what clients see. */
export function LookForm({ firm }: { firm: Firm }) {
  const [colour, setColour] = useState(firm.colour);
  const [logo, setLogo] = useState(firm.logo);
  const [file, setFile] = useState<File | null>(null);
  const [tooBig, setTooBig] = useState(false);
  const [state, act, pending] = useActionState<FormState, FormData>((previous, form) => {
    if (file) form.set("logo", file);
    form.set("colour", colour);
    form.set("removeLogo", logo ? "no" : "yes");
    return safely(saveLook(previous, form));
  }, {});

  const pick = (picked?: File) => {
    if (!picked) return;
    setTooBig(picked.size > MAX_LOGO_BYTES);
    if (picked.size > MAX_LOGO_BYTES) return;
    setFile(picked);
    setLogo(URL.createObjectURL(picked));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem] xl:items-start">
      <FolderCard tone="lilac" title="Logo and colour">
        <ActionForm act={act} className="grid gap-8">
          <div>
            <p className={label}>Logo</p>
            <div className="grid gap-3 @sm:grid-cols-2">
              <label className={`${lightPill} cursor-pointer border-dashed border-neutral-400 focus-within:outline-2 focus-within:outline-offset-2`}>
                <ImageUp className="size-4" aria-hidden="true" /> {logo ? "Change logo" : "Add a logo"}
                <input type="file" accept={LOGO_ACCEPT} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              {logo && (
                <button type="button" onClick={() => { setLogo(null); setFile(null); }} className={lightPill}>
                  Remove <Trash2 className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">PNG, JPG or WebP, under 1 MB. With no logo, clients see your initials.</p>
            {tooBig && <p role="alert" className="mt-3 text-sm font-medium text-danger">This logo is too big. Use one under 1 MB.</p>}
          </div>
          <fieldset>
            <legend className={label}>Colour</legend>
            <div className="flex flex-wrap gap-3">
              {COLOURS.map(([hex, name]) => (
                <label key={hex} title={name} style={{ background: hex }} className="grid size-11 cursor-pointer place-items-center rounded-full text-white focus-within:outline-2 focus-within:outline-offset-2 has-checked:ring-2 has-checked:ring-ink has-checked:ring-offset-2">
                  <input type="radio" name="swatch" value={hex} checked={colour.toUpperCase() === hex} onChange={() => setColour(hex)} className="sr-only" />
                  <span className="sr-only">{name}</span>
                  {colour.toUpperCase() === hex && <Check className="size-5" aria-hidden="true" />}
                </label>
              ))}
            </div>
            <label className="mt-5 flex min-h-11 w-fit cursor-pointer items-center gap-3 text-sm font-semibold">
              <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} className="size-11 cursor-pointer rounded-xl border border-line bg-white p-1" />
              Use another colour
            </label>
          </fieldset>
          <FormError>{state.error}</FormError>
          <FormDone>{state.done}</FormDone>
          <button type="submit" disabled={pending} className={`${darkPill} w-full sm:w-auto sm:justify-self-start`}>
            {pending ? "Saving" : "Save"} <Check className="size-4" aria-hidden="true" />
          </button>
        </ActionForm>
      </FolderCard>

      <FolderCard tone="plain" title="What clients see">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-canvas p-5 pt-6">
          <FirmStripe colour={colour} />
          <FirmBadge firm={{ ...firm, colour, logo }} />
          <p className="mt-6 text-lg leading-tight font-semibold"><span className="font-serif text-[1.2em] font-normal italic">Hello,</span> your client</p>
          <div className="mt-4 rounded-2xl bg-sky">
            <p className="px-4 py-2.5 text-xs font-semibold">Latest update</p>
            <p className="rounded-2xl bg-white p-4 text-sm">Case adjourned.</p>
          </div>
        </div>
      </FolderCard>
    </div>
  );
}
