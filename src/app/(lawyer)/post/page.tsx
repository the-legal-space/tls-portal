import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PostForm } from "@/components/post-form";
import { Bone, darkPill, Loading, Notice, PageTitle } from "@/components/ui";
import { getCases, getCredits, getLawyer } from "@/lib/data";
import { lagosToday } from "@/lib/dates";

export const metadata: Metadata = { title: "Post update" };

export default function PostPage({ searchParams }: PageProps<"/post">) {
  return (
    <div className="mx-auto max-w-2xl lg:mx-0">
      <PageTitle first="Post" note="Your client gets a message as soon as you send.">an update</PageTitle>
      <Suspense fallback={<PostLoading />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/post">, "searchParams">) {
  const [{ case: picked }, lawyer, cases, credits] = await Promise.all([searchParams, getLawyer(), getCases(), getCredits()]);
  if (cases.length === 0) {
    return (
      <Notice title="No cases yet" action={<Link href="/cases/new?next=post" className={darkPill}>Add a case</Link>}>
        Add a client and case first. Then you can post an update.
      </Notice>
    );
  }
  const pickedId = cases.some((c) => c.id === picked) ? String(picked) : "";
  return (
    <PostForm
      key={pickedId}
      firmName={lawyer.firm.name}
      today={lagosToday()}
      pickedId={pickedId}
      creditsLeft={credits.rolledLeft + credits.newLeft}
      cases={cases.map(({ id, title, clientName, status, nextCourtDate }) => ({ id, title, clientName, status, nextCourtDate }))}
    />
  );
}

function PostLoading() {
  return (
    <Loading>
      <Bone className="h-28" />
      <Bone className="mt-6 h-72" />
      <Bone className="mt-6 h-28" />
    </Loading>
  );
}
