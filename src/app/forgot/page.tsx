import type { Metadata } from "next";
import Link from "next/link";
import { EntryPage } from "@/components/entry-page";
import { ForgotForm } from "@/components/reset-forms";
import { FolderCard } from "@/components/ui";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <EntryPage first="Forgot" rest="your password?" note="Enter your email and we will send you a link to choose a new one.">
      <FolderCard tone="lilac" title="Get a new password">
        <ForgotForm />
      </FolderCard>
      <Link href="/login" className="mt-4 grid min-h-11 place-items-center text-sm font-semibold underline underline-offset-4">Back to log in</Link>
    </EntryPage>
  );
}
