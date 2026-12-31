import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EntryPage } from "@/components/entry-page";
import { LoginForm } from "@/components/login-form";
import { noteBox } from "@/components/ui";
import { SAMPLE_LOGINS, SAMPLE_PASSWORD } from "@/lib/sample-store";

export const metadata: Metadata = { title: "Log in" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <EntryPage first="Welcome" rest="back" note="Log in to update your clients.">
      <Suspense><Ended searchParams={searchParams} /></Suspense>
      <LoginForm />
      <div className="mt-4 grid justify-items-center text-center text-sm">
        <Link href="/signup" className="flex min-h-11 flex-wrap content-center justify-center gap-x-1.5 text-muted">
          New here? <span className="font-semibold text-ink underline underline-offset-4">Sign up your firm or yourself</span>
        </Link>
        <Link href="/client" className="flex min-h-11 flex-wrap content-center justify-center gap-x-1.5 text-muted">
          Are you a client? <span className="font-semibold text-ink underline underline-offset-4">See your case</span>
        </Link>
      </div>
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
