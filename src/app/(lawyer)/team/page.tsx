import type { Metadata } from "next";
import { Suspense } from "react";
import { InviteForm, InviteList, MemberCard, TeamCheck } from "@/components/team";
import { Bone, FolderCard, Loading, PageTitle } from "@/components/ui";
import { getTeam } from "@/lib/data";
import { formatDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <>
      <PageTitle first="Your" note="Only people on this list can see your firm's cases.">team</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-40" /><Bone className="mt-6 h-40" /></Loading>}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const { members, invites, checkDue, pauseDays, inviteDays } = await getTeam();
  const current = members.filter((m) => m.state !== "removed");
  const removed = members.filter((m) => m.state === "removed");
  return (
    <>
      {checkDue && current.length > 1 && <TeamCheck />}
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="min-w-0">
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
            {current.map((m) => <MemberCard key={m.userId} member={m} />)}
          </ul>
          <p className="mt-6 text-sm leading-relaxed text-muted">
            A lawyer who does not log in for {pauseDays} days is paused until an admin lets them back in.
          </p>
          {removed.length > 0 && (
            <div className="mt-6">
              <FolderCard tone="plain" title="Removed">
              <ul className="-my-5 divide-y divide-line text-sm">
                {removed.map((m) => (
                  <li key={m.userId} className="py-5">
                    <span className="font-semibold break-words">{m.name}</span>
                    <span className="mt-1 block text-muted">{m.removedAt && formatDate(m.removedAt)}</span>
                  </li>
                ))}
              </ul>
              </FolderCard>
            </div>
          )}
        </div>
        <div className="grid min-w-0 gap-6">
          <InviteForm days={inviteDays} />
          {invites.length > 0 && <InviteList invites={invites} />}
        </div>
      </div>
    </>
  );
}
