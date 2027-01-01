import type { ReactNode } from "react";
import { product } from "@/config/product";

export const tones = {
  rose: { tab: "bg-rose", from: "#f9b4b4", to: "#e05252" },
  sky: { tab: "bg-sky", from: "#a9cbff", to: "#4b8dff" },
  lilac: { tab: "bg-lilac", from: "#f0b3f3", to: "#b455c4" },
  mint: { tab: "bg-mint", from: "#a9ecb0", to: "#3fae55" },
  plain: { tab: "bg-tab", from: "#dcdcdc", to: "#8c8c8c" },
} as const;
export type Tone = keyof typeof tones;

export const pill =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-[color,background-color,scale] duration-200 active:scale-95 [&_svg]:shrink-0";
export const darkPill = `${pill} bg-ink text-white hover:bg-neutral-800 disabled:bg-neutral-400`;
export const lightPill = `${pill} border border-line bg-white hover:bg-head`;

/** A quiet box for notes such as test mode. */
export const noteBox = "rounded-card bg-head px-6 py-5 text-sm leading-relaxed";

/** The top of a page: first word in the italic serif, then a short line. */
export function PageTitle({ first, children, note }: { first: string; children: ReactNode; note: ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight break-words">
        <span className="font-serif text-[1.2em] font-normal italic">{first}</span> {children}
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{note}</p>
    </header>
  );
}

/** A label with its value under it, so a long value always has the full width. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** "Hello," in the italic serif, then the name in the main font. */
export function Greeting({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <div className="min-w-0">
      <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight break-words">
        <span className="font-serif text-[1.2em] font-normal italic">Hello,</span> {name}
      </h1>
      {children && <p className="mt-2 text-sm leading-relaxed text-muted">{children}</p>}
    </div>
  );
}

/**
 * White card sitting on a coloured tab, like a folder. A status goes in the tab,
 * never beside the text. `side` is a short word at the right of the tab.
 * `fill` makes cards in one row the same height.
 */
export function FolderCard({ title, side, tone, fill = false, children }: {
  title: ReactNode; side?: ReactNode; tone: Tone; fill?: boolean; children: ReactNode;
}) {
  return (
    <section className={`@container min-w-0 rounded-card ${tones[tone].tab} ${fill ? "flex h-full flex-col" : ""}`}>
      <div className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm">
        <h2 className="min-w-0 font-semibold">{title}</h2>
        {side && <span className="shrink-0">{side}</span>}
      </div>
      <div className={`rounded-card bg-white p-6 ${fill ? "flex flex-1 flex-col" : ""}`}>{children}</div>
    </section>
  );
}

export function Folder({ tone, className }: { tone: Tone; className?: string }) {
  const { from, to } = tones[tone];
  const id = `folder-${tone}`;
  return (
    <svg viewBox="0 0 68 58" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <path d="M4 14a4 4 0 0 1 4-4h28l5-7a4 4 0 0 1 3-2h16a4 4 0 0 1 4 4v30H4z" fill={from} />
      <rect x="8" y="9" width="52" height="24" rx="2" fill="#fff" />
      <path d="M1 21a4 4 0 0 1 4-4h26c3 0 4-3 7-3h25a4 4 0 0 1 4 4l-3 35a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill={`url(#${id})`} />
    </svg>
  );
}

export function Notice({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-white px-6 py-12 text-center">
      <Folder tone="sky" className="mx-auto mb-5 w-16" />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-card bg-neutral-200/70 ${className}`} />;
}

export function Loading({ children }: { children: ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Loading</span>
      {children}
    </div>
  );
}

/** The only place a client sees our name. */
export function ClientFooter() {
  return <p className="py-6 text-center text-xs text-muted">Client Portal by {product.company}</p>;
}
