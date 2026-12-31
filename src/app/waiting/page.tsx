import type { Metadata } from "next";
import { Suspense } from "react";
import { EntryPage } from "@/components/entry-page";
import { Bone, FolderCard, lightPill, Loading } from "@/components/ui";
import { logOut } from "@/lib/account-actions";
import { getWaiting } from "@/lib/data";

export const metadata: Metadata = { title: "Approval" };

export default function WaitingPage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md px-6 py-24"><Loading><Bone className="h-64" /></Loading></main>}>
      <Waiting />
    </Suspense>
  );
}

async function Waiting() {
  const { personName, firmName, status, declineReason } = await getWaiting();
  const declined = status === "declined";
  return (
    <EntryPage first="Hello," rest={personName} note={firmName === personName ? "Lawyer who works alone" : firmName}>
      <FolderCard tone={declined ? "rose" : "sky"} title={declined ? "Not approved" : "We are checking your details"}>
        <p className="leading-relaxed">
          {declined
            ? "We could not approve this sign up."
            : "We will check your registration and call you. You can add clients and cases once we approve you."}
        </p>
        {declineReason && <p className="mt-5 rounded-2xl bg-canvas px-5 py-4 text-sm leading-relaxed break-words">{declineReason}</p>}
      </FolderCard>
      <form action={logOut} className="mt-6">
        <button type="submit" className={`${lightPill} w-full`}>Log out</button>
      </form>
    </EntryPage>
  );
}
