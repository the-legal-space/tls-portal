import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EntryPage } from "@/components/entry-page";
import { LoginForm } from "@/components/login-form";
import { FolderCard, lightPill, noteBox } from "@/components/ui";
import { SAMPLE_LOGINS, SAMPLE_PASSWORD } from "@/lib/sample-store";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <EntryPage first="Welcome" rest="back" note="Log in to update your clients.">
      <Suspense><Ended searchParams={searchParams} /></Suspense>
      <FolderCard tone="rose" title="Lawyer login">
        <LoginForm />
      </FolderCard>
      <Link href="/signup" className={`${lightPill} mt-6 min-h-13 w-full text-center text-balance`}>New here? Sign up your firm or yourself</Link>
      <Link href="/client" className="mt-2 grid min-h-11 place-items-center text-sm font-semibold underline underline-offset-4">Are you a client? See your case</Link>
      <div className={`${noteBox} mt-6`}>
        <p>Test mode. The password for all of these is {SAMPLE_PASSWORD}.</p>
        <ul className="mt-2 grid gap-1">
          {SAMPLE_LOGINS.map((l) => <li key={l.email}>{l.who}: {l.email}</li>)}
        </ul>
      </div>
    </EntryPage>
  );
}

/** For someone whose login ended while they were away, or who has just chosen a new password. */
async function Ended({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { ended, reset } = await searchParams;
  const says = reset === "1" ? "Your new password is saved. Log in with it now." : ended === "1" ? "You have been logged out. Log in to carry on." : null;
  if (!says) return null;
  return <p role="status" className="mb-6 rounded-card bg-lilac px-6 py-5 text-sm leading-relaxed font-medium">{says}</p>;
}
