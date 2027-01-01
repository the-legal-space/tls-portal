import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EntryPage } from "@/components/entry-page";
import { LoginForm } from "@/components/login-form";
import { lightPill } from "@/components/ui";
import { getFirmPage } from "@/lib/data";
import { SAMPLE_EMAIL, SAMPLE_PASSWORD } from "@/lib/sample-store";
import { shareCard } from "@/lib/share-card";
import { product } from "@/config/product";

export const metadata: Metadata = {
  title: "Log in",
  ...shareCard(`Log in | ${product.name}`, "For lawyers. Log in to update your clients.", "/login"),
};
export const viewport: Viewport = { themeColor: "#080808" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <EntryPage first="Welcome" rest="back" note="Log in to update your clients.">
      <Suspense><Ended searchParams={searchParams} /></Suspense>
      <LoginForm sampleEmail={SAMPLE_EMAIL} samplePassword={SAMPLE_PASSWORD} />
      <Suspense fallback={<ToClient href="/client" />}><BackToFirm searchParams={searchParams} /></Suspense>
      <Link href="/signup" className="mt-3 flex min-h-11 flex-wrap content-center justify-center gap-x-1.5 text-sm text-muted">
        New here? <span className="font-semibold text-ink">Sign up your firm or yourself</span>
      </Link>
    </EntryPage>
  );
}

const ToClient = ({ href }: { href: string }) => (
  <Link href={href} className={`${lightPill} mt-3 min-h-13 w-full text-base`}>I am a client</Link>
);

/** Someone who came from a firm's page goes back to that firm. */
async function BackToFirm({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const firm = await getFirmPage((await searchParams).firm);
  return <ToClient href={firm ? `/f/${firm.slug}` : "/client"} />;
}

/** For someone whose login ended while they were away, or who has just chosen a new password. */
async function Ended({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { ended, reset } = await searchParams;
  if (reset !== "1" && ended !== "1") return null;
  return (
    <p role="status" className={`mb-6 rounded-2xl px-5 py-4 text-sm leading-relaxed font-medium ${reset === "1" ? "bg-mint" : "bg-butter"}`}>
      {reset === "1" ? "Your new password is saved. Log in with it now." : "You have been logged out. Log in to carry on."}
    </p>
  );
}
