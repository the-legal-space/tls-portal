import { ArrowRight } from "lucide-react";
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { EntryPage } from "@/components/entry-page";
import { Bone, lightPill, Loading, Notice } from "@/components/ui";
import { chooseFirm, logOut } from "@/lib/account-actions";
import { getMyFirms } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Choose a firm" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function FirmsPage() {
  return (
    <EntryPage first="Choose" rest="a firm" note="Each firm's cases are kept apart.">
      <Suspense fallback={<Loading><Bone className="h-40" /></Loading>}>
        <Firms />
      </Suspense>
      <form action={logOut} className="mt-6">
        <button type="submit" className={`${lightPill} w-full`}>Log out</button>
      </form>
    </EntryPage>
  );
}

async function Firms() {
  const firms = await getMyFirms();
  if (firms.length === 0) return <Notice title="No firm to open">Ask your firm&apos;s admin to invite you.</Notice>;
  return (
    <ul className="grid gap-6">
      {firms.map((f) => (
        <li key={f.id}>
          <form action={chooseFirm.bind(null, f.id)}>
            <button type="submit" className="flex w-full items-center gap-4 rounded-card border border-line bg-white p-6 text-left hover:bg-head">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-sm font-bold text-white" aria-hidden="true">{f.initials}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{f.name}</span>
                <span className="text-sm text-muted">{ROLE_LABELS[f.role]}</span>
              </span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
