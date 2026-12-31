import type { Metadata } from "next";
import Link from "next/link";
import { EntryPage } from "@/components/entry-page";
import { SignUpForm } from "@/components/signup-form";

export const metadata: Metadata = { title: "Sign up" };

export default function SignUpPage() {
  return (
    <EntryPage first="Join" rest="as a firm or lawyer" wide note="If your firm is already here, do not sign up. Ask your firm's admin to invite you.">
      <SignUpForm />
      <Link href="/login" className="mt-4 inline-flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4">
        I have an account. Log in
      </Link>
    </EntryPage>
  );
}
