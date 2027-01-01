import type { ReactNode } from "react";
import Link from "next/link";
import { product } from "@/config/product";
import { Logo } from "./logo";
import { darkPill, lightPill } from "./ui";

// The parts shared by the public pages: the microsite and the Terms. Clients of a firm never need them.

/** A big heading with its first word in the italic serif. */
export function Big({ as: Tag = "h2", first, children, className = "" }: {
  as?: "h1" | "h2"; first: string; children: ReactNode; className?: string;
}) {
  return (
    <Tag className={`font-semibold tracking-tight text-balance ${className || "text-4xl leading-[1.08] sm:text-5xl"}`}>
      <span className="font-serif text-[1.14em] font-normal italic">{first}</span> {children}
    </Tag>
  );
}

export function SiteHeader() {
  const link = "hidden min-h-11 items-center px-3 text-sm font-semibold hover:text-muted lg:inline-flex";
  return (
    <header className="flex items-center justify-between gap-2 py-6">
      <Link href="/" aria-label="Home" className="flex min-h-11 items-center"><Logo className="w-26 min-[22rem]:w-34 sm:w-52" /></Link>
      <nav aria-label="Main" className="flex shrink-0 items-center">
        <Link href="/#how" className={link}>How it works</Link>
        <Link href="/#security" className={link}>Security</Link>
        <Link href="/#prices" className={link}>Prices</Link>
        <Link href="/login" className="inline-flex min-h-11 items-center px-3 text-sm font-semibold hover:text-muted">Log in</Link>
        <Link href="/client" className={`${lightPill} max-sm:px-4`}>I&apos;m a client</Link>
        <Link href="/signup" className={`${darkPill} ml-2 max-sm:hidden`}>Sign up</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  const link = "inline-flex min-h-11 items-center text-sm font-semibold hover:text-muted";
  return (
    <footer className="mt-6 grid gap-6 py-10 md:grid-cols-[1fr_auto] md:items-end">
      <div>
        <Logo className="w-48" />
        <p className="mt-4 text-sm leading-relaxed text-muted">8B Chris Alli Crescent, Ikoyi, Lagos, Nigeria</p>
      </div>
      <nav aria-label="More" className="flex flex-wrap gap-x-6">
        <Link href="/terms" className={link}>Terms</Link>
        <Link href="/login" className={link}>Lawyer login</Link>
        <Link href="/client" className={link}>I&apos;m a client</Link>
        {product.website && <a href={product.website} className={link}>Main website</a>}
      </nav>
    </footer>
  );
}

export const SitePage = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto max-w-7xl px-6"><SiteHeader />{children}<SiteFooter /></div>
);
