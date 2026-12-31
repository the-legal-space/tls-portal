import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { AcceptInviteForm } from "@/components/accept-invite-form";
import { EntryLoading, EntryPage } from "@/components/entry-page";
import { getInvite } from "@/lib/data";
import { ROLE_LABELS } from "@/lib/types";

// The link is a secret, so never pass it on to another website.
export const metadata: Metadata = { title: "Join your firm", referrer: "no-referrer" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<EntryLoading />}>
      <Invite params={params} />
    </Suspense>
  );
}

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const invite = await getInvite(token);
  if (!invite) {
    return <EntryPage first="Sorry," rest="this invite does not work" note="It may have expired or been used. Ask your firm's admin for a new one." />;
  }
  return (
    <EntryPage first="Join" rest={invite.firmName} note={`You were invited as: ${ROLE_LABELS[invite.role]}.`}>
      <AcceptInviteForm token={token} email={invite.email} hasAccount={invite.hasAccount} />
    </EntryPage>
  );
}
