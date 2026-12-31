import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EntryPage } from "@/components/entry-page";
import { ResetForm } from "@/components/reset-forms";
import { Bone, darkPill, FolderCard, Loading, Notice } from "@/components/ui";
import { openReset } from "@/lib/resets";

// The link is a secret, so never pass it on to another website.
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default function ResetPage({ params }: PageProps<"/reset/[token]">) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md px-6 py-24"><Loading><Bone className="h-80" /></Loading></main>}>
      <Reset params={params} />
    </Suspense>
  );
}

async function Reset({ params }: Pick<PageProps<"/reset/[token]">, "params">) {
  await connection();
  const { token } = await params;
  if (!openReset(token)) {
    return (
      <main className="mx-auto max-w-md px-6 pt-16">
        <Notice title="This link does not work" action={<Link href="/forgot" className={darkPill}>Get a new link</Link>}>
          It may have expired or been used.
        </Notice>
      </main>
    );
  }
  return (
    <EntryPage first="Choose" rest="a new password" note="This logs you out on every phone and computer.">
      <FolderCard tone="lilac" title="New password">
        <ResetForm token={token} />
      </FolderCard>
    </EntryPage>
  );
}
