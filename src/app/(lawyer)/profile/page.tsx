import type { Metadata } from "next";
import { Suspense } from "react";
import { Devices, NameForm, PasswordForm } from "@/components/profile-forms";
import { Bone, Detail, FolderCard, Loading, PageTitle } from "@/components/ui";
import { getProfile } from "@/lib/data";
import { formatDate, formatTime } from "@/lib/dates";
import { ROLE_LABELS } from "@/lib/types";

export const metadata: Metadata = { title: "Your profile" };

export default function ProfilePage() {
  return (
    <>
      <PageTitle first="Your" note="Your own details and how you log in.">profile</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-72" /><Bone className="mt-6 h-72" /></Loading>}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const me = await getProfile();
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_22rem] xl:items-start">
      <div className="grid min-w-0 gap-6">
        <FolderCard tone="sky" title="Your details" side={ROLE_LABELS[me.role]}>
          <NameForm name={me.name} />
          <dl className="mt-6 grid gap-6 border-t border-line pt-6 @md:grid-cols-2">
            <Detail label="Email">{me.email}</Detail>
            <Detail label="Firm">{me.firmName}</Detail>
            <Detail label="Last login">
              {me.lastLoginAt ? `${formatDate(me.lastLoginAt)}, ${formatTime(me.lastLoginAt)}` : "Not yet"}
            </Detail>
          </dl>
        </FolderCard>
        <PasswordForm />
      </div>
      <Devices count={me.devices} />
    </div>
  );
}
