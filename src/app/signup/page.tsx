import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { EntryPage } from "@/components/entry-page";
import { SignUpForm } from "@/components/signup-form";

export const metadata: Metadata = { title: "Sign up" };
export const viewport: Viewport = { themeColor: "#080808" };

export default function SignUpPage() {
  return (
    <EntryPage first="Join" rest="as a firm or lawyer" note="If your firm is already here, do not sign up. Ask your firm's admin to invite you.">
      <SignUpForm />
      <Link href="/login" className="mt-4 flex min-h-11 flex-wrap content-center justify-center gap-x-1.5 text-sm text-muted">
        Have an account? <span className="font-semibold text-ink underline underline-offset-4">Log in</span>
      </Link>
    </EntryPage>
  );
}
