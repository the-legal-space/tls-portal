"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState } from "react";
import { createClient, type CreateState } from "@/lib/actions";
import { OFFLINE } from "@/lib/safely";
import { ActionForm } from "./action-form";
import { ClientFields, CreateProblem } from "./client-fields";
import { darkPill, FolderCard } from "./ui";

export function NewClientForm() {
  const router = useRouter();
  const [state, act, pending] = useActionState<CreateState, FormData>(async (previous, form) => {
    try {
      const result = await createClient(previous, form);
      if (result.status === "created") startTransition(() => router.replace(`/clients/${result.clientId}`));
      return result;
    } catch {
      return { status: "error", message: OFFLINE };
    }
  }, { status: "idle" });
  const busy = pending || state.status === "created";
  return (
    <ActionForm act={act} className="grid gap-6">
      <FolderCard tone="rose" title="Client details"><ClientFields /></FolderCard>
      <CreateProblem state={state} />
      <button type="submit" disabled={busy} className={`${darkPill} min-h-13 w-full text-base`}>
        {busy ? "Saving" : "Save client"} <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </ActionForm>
  );
}
