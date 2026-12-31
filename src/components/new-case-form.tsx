"use client";

import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { createCase, type CreateState } from "@/lib/actions";
import { matchesClient } from "@/lib/find-client";
import { showPhone } from "@/lib/phone";
import { OFFLINE } from "@/lib/safely";
import type { ClientRow } from "@/lib/types";
import { ActionForm } from "./action-form";
import { ClientFields, CreateProblem } from "./client-fields";
import { field } from "./fields";
import { darkPill, FolderCard } from "./ui";

export function NewCaseForm({ thenPost, clients, pickedId }: { thenPost: boolean; clients: ClientRow[]; pickedId: string }) {
  const router = useRouter();
  const [isNew, setIsNew] = useState(clients.length === 0);
  const [state, act, pending] = useActionState<CreateState, FormData>(async (previous, form) => {
    try {
      const result = await createCase(previous, form);
      if (result.status === "created") {
        startTransition(() => router.replace(thenPost ? `/post?case=${result.caseId}` : `/cases/${result.caseId}`));
      }
      return result;
    } catch {
      return { status: "error", message: OFFLINE };
    }
  }, { status: "idle" });
  const busy = pending || state.status === "created";

  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="rose" title="1. The client">
        {clients.length > 0 && (
          <div role="group" aria-label="Which client" className="mb-6 grid grid-cols-2 gap-1 rounded-full bg-ink p-1">
            {[{ text: "Your clients", on: !isNew }, { text: "New client", on: isNew }].map((t) => (
              <button
                key={t.text}
                type="button"
                aria-pressed={t.on}
                onClick={() => setIsNew(t.text === "New client")}
                className={`min-h-11 rounded-full px-3 text-sm font-semibold ${t.on ? "bg-white" : "text-white hover:bg-white/10"}`}
              >
                {t.text}
              </button>
            ))}
          </div>
        )}
        {isNew ? <ClientFields /> : <PickClient clients={clients} pickedId={pickedId} />}
      </FolderCard>

      <FolderCard tone="sky" title={<label htmlFor="title">2. The case name</label>}>
        <input id="title" name="title" required maxLength={200} autoComplete="off" placeholder="Okafor v. Zenith Homes Ltd" className={`${field} h-13`} />
      </FolderCard>

      <CreateProblem state={state} />
      <button type="submit" disabled={busy} className={`${darkPill} min-h-13 w-full text-base`}>
        {busy ? "Saving" : "Save case"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}

/** Picking from the list means nobody types the same client twice. */
function PickClient({ clients, pickedId }: { clients: ClientRow[]; pickedId: string }) {
  const [picked, setPicked] = useState(pickedId);
  const [search, setSearch] = useState("");
  // The one that is picked always stays on the screen, at the top.
  const shown = clients
    .filter((c) => c.id === picked || matchesClient(c, search))
    .sort((a, b) => Number(b.id === pickedId) - Number(a.id === pickedId));
  return (
    <>
      <label className={`${field} flex h-13 items-center gap-3 focus-within:border-ink focus-within:bg-white`}>
        <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="sr-only">Search your clients</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          // Enter searches. It must not send the form.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder="Search name or phone"
          className="w-full min-w-0 bg-transparent outline-none placeholder:text-muted"
        />
      </label>
      <fieldset className="mt-4 max-h-80 overflow-y-auto rounded-2xl border border-line">
        <legend className="sr-only">Your clients</legend>
        {shown.length === 0 && <p className="p-5 text-sm leading-relaxed text-muted">No client found. Tap New client to add them.</p>}
        <div className="divide-y divide-line">
          {shown.map((c) => (
            <label key={c.id} className="flex cursor-pointer items-center gap-4 px-5 py-4 has-checked:bg-mint">
              <input
                type="radio" name="clientId" value={c.id} required checked={picked === c.id}
                onChange={() => setPicked(c.id)} className="size-5 shrink-0 accent-ink"
              />
              <span className="min-w-0">
                <span className="block text-sm font-semibold break-words">{c.name}</span>
                <span className="mt-0.5 block text-sm text-muted">{showPhone(c.phone)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
