import type { ReactNode } from "react";
import Link from "next/link";
import { product } from "@/config/product";
import { Logo } from "./logo";
import { ScrollMotion } from "./scroll-motion";
import { darkPill, lightPill } from "./ui";

// The parts shared by the public pages: the microsite and the Terms. Clients of a firm never need them.

/** A big heading with its first word in the italic serif. */
export function Big({ as: Tag = "h2", first, children, className = "" }: {
  as?: "h1" | "h2"; first: string; children: ReactNode; className?: string;
}) {
  return (
    <Tag className={`font-semibold tracking-tight text-balance ${className || "text-4xl leading-[1.08] sm:text-5xl"}`}>
      <span className="first-word inline-block origin-bottom-left font-serif text-[1.14em] font-normal italic">{first}</span> {children}
    </Tag>
  );
}

export function SiteHeader() {
  const link = "inline-flex min-h-11 items-center text-[0.8125rem] font-semibold whitespace-nowrap transition hover:text-muted active:scale-95 sm:text-sm";
  const pill = "whitespace-nowrap max-sm:px-4";
  return (
    // Laptops: the logo, the links in the exact centre, then the two buttons. Smaller screens: the links sit on a second row.
    <header className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 py-6 lg:grid-cols-[1fr_auto_1fr]">
      <Link href="/" aria-label="Home" className="flex min-h-11 items-center justify-self-start"><Logo className="text-lg sm:text-2xl" /></Link>
      <nav aria-label="Main" className="flex justify-between max-lg:order-last max-lg:col-span-2 sm:justify-center sm:gap-8">
        <Link href="/#how" className={link}>How it works</Link>
        <Link href="/#security" className={link}>Security</Link>
        <Link href="/#prices" className={link}>Prices</Link>
        <Link href="/client" className={link}>I&apos;m a client</Link>
      </nav>
      <div className="flex gap-1.5 justify-self-end sm:gap-2">
        <Link href="/login" className={`${lightPill} ${pill}`}>Log in</Link>
        <Link href="/signup" className={`${darkPill} ${pill}`}>Sign up</Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const link = "inline-flex min-h-11 items-center text-sm font-semibold hover:text-muted";
  return (
    <footer className="mt-6 grid gap-6 py-10 md:grid-cols-[1fr_auto] md:items-end">
      <div>
        <p><Logo className="text-2xl" /></p>
        {/* Right under the logo. The link is taller than its words, so it is easy to tap. */}
        <a href={product.website} className="-mb-3 inline-flex min-h-11 items-start pt-1 text-sm font-medium text-muted hover:text-ink">By {product.company}</a>
      </div>
      <nav aria-label="More" className="flex flex-wrap gap-x-6">
        <Link href="/terms" className={link}>Terms</Link>
        <Link href="/login" className={link}>Lawyer login</Link>
        <Link href="/client" className={link}>I&apos;m a client</Link>
      </nav>
    </footer>
  );
}

export const SitePage = ({ children }: { children: ReactNode }) => (
  // Clipped sideways, because the moving ready lines are wider than the screen.
  <div className="overflow-x-clip"><div className="mx-auto max-w-7xl px-6"><SiteHeader />{children}<SiteFooter /></div><ScrollMotion /></div>
);
