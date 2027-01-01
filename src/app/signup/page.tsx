import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { EntryPage } from "@/components/entry-page";
import { SignUpForm } from "@/components/signup-form";
import { shareCard } from "@/lib/share-card";
import { product } from "@/config/product";

export const metadata: Metadata = {
  title: "Sign up",
  ...shareCard(`Sign up your firm | ${product.name}`, "Post a case update in under a minute. Your client sees it on their phone.", "/signup"),
};
export const viewport: Viewport = { themeColor: "#080808" };

export default function SignUpPage() {
  return (
    <EntryPage first="Join" rest="as a firm or lawyer" note="If your firm is already here, do not sign up. Ask your firm's admin to invite you.">
      <SignUpForm />
      <Link href="/login" className="mt-4 flex min-h-11 flex-wrap content-center justify-center gap-x-1.5 text-sm text-muted">
        Have an account? <span className="font-semibold text-ink">Log in</span>
      </Link>
    </EntryPage>
  );
}
