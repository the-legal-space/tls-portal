import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInviteForm } from "@/components/accept-invite-form";
import { EntryPage } from "@/components/entry-page";
import { Bone, FolderCard, Loading, Notice } from "@/components/ui";
import { getInvite } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/types";

// The link is a secret, so never pass it on to another website.
export const metadata: Metadata = { title: "Join your firm", referrer: "no-referrer" };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-md px-6 py-24"><Loading><Bone className="h-80" /></Loading></main>}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const invite = await getInvite(token);
  if (!invite) {
    return (
      <main className="mx-auto max-w-md px-6 pt-16">
        <Notice title="This invite does not work">It may have expired or been used. Ask your firm&apos;s admin for a new one.</Notice>
      </main>
    );
  }
  return (
    <EntryPage first="Join" rest={invite.firmName} note={`You were invited as: ${ROLE_LABELS[invite.role]}.`}>
      <FolderCard tone="lilac" title={invite.hasAccount ? "Log in to join" : "Set up your login"}>
        <AcceptInviteForm token={token} email={invite.email} hasAccount={invite.hasAccount} />
      </FolderCard>
    </EntryPage>
  );
}
