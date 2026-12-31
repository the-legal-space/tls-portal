import type { Metadata } from "next";
import { Suspense } from "react";
import { NoticeList } from "@/components/notice-list";
import { Bone, Loading, Notice, PageTitle } from "@/components/ui";
import { getNotices } from "@/lib/notices";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <div className="max-w-3xl">
      <PageTitle first="Your" note="Things to act on. Each one goes away once it is done.">notifications</PageTitle>
      <Suspense fallback={<Loading><Bone className="h-72" /></Loading>}>
        <Notices />
      </Suspense>
    </div>
  );
}

async function Notices() {
  const notices = await getNotices();
  if (notices.length === 0) return <Notice title="Nothing new">We will tell you here when a case needs you.</Notice>;
  return <NoticeList notices={notices} />;
}
