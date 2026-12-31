import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { EntryLoading, EntryPage } from "@/components/entry-page";
import { ResetForm } from "@/components/reset-forms";
import { darkPill } from "@/components/ui";
import { openReset } from "@/lib/resets";

// The link is a secret, so never pass it on to another website.
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function ResetPage({ params }: PageProps<"/reset/[token]">) {
  return (
    <Suspense fallback={<EntryLoading />}>
      <Reset params={params} />
    </Suspense>
  );
}

async function Reset({ params }: Pick<PageProps<"/reset/[token]">, "params">) {
  await connection();
  const { token } = await params;
  if (!openReset(token)) {
    return (
      <EntryPage first="Sorry," rest="this link does not work" note="It may have expired or been used.">
        <Link href="/forgot" className={`${darkPill} min-h-13 w-full text-base`}>Get a new link</Link>
      </EntryPage>
    );
  }
  return (
    <EntryPage first="Choose" rest="a new password" note="This logs you out on every phone and computer.">
      <ResetForm token={token} />
    </EntryPage>
  );
}
