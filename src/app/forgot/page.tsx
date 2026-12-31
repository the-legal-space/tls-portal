import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { EntryPage } from "@/components/entry-page";
import { ForgotForm } from "@/components/reset-forms";

export const metadata: Metadata = { title: "Forgot password" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function ForgotPage() {
  return (
    <EntryPage first="Forgot" rest="your password?" note="Enter your email and we will send you a link to choose a new one.">
      <ForgotForm />
      <Link href="/login" className="mt-4 grid min-h-11 place-items-center text-sm font-semibold underline underline-offset-4">Back to log in</Link>
    </EntryPage>
  );
}
