import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { EntryLoading, EntryPage } from "@/components/entry-page";
import { lightPill } from "@/components/ui";
import { logOut } from "@/lib/account-actions";
import { getWaiting } from "@/lib/data";

export const metadata: Metadata = { title: "Approval" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function WaitingPage() {
  return (
    <Suspense fallback={<EntryLoading />}>
      <Waiting />
    </Suspense>
  );
}

async function Waiting() {
  const { personName, firmName, status, declineReason } = await getWaiting();
  const declined = status === "declined";
  return (
    <EntryPage first="Hello," rest={personName} note={firmName === personName ? "Lawyer who works alone" : firmName}>
      <section className={`rounded-card p-6 ${declined ? "bg-rose" : "bg-sky"}`}>
        <h2 className="font-semibold">{declined ? "Not approved" : "We are checking your details"}</h2>
        <p className="mt-2 text-sm leading-relaxed">
          {declined
            ? "We could not approve this sign up."
            : "We will check your registration and call you. You can add clients and cases once we approve you."}
        </p>
        {declineReason && <p className="mt-5 rounded-2xl bg-white px-5 py-4 text-sm leading-relaxed break-words">{declineReason}</p>}
      </section>
      <form action={logOut} className="mt-6">
        <button type="submit" className={`${lightPill} w-full`}>Log out</button>
      </form>
    </EntryPage>
  );
}
