"use client";

import {
  ArrowLeftRight, ChevronLeft, ChevronRight, Coins, ContactRound, FolderPlus, LayoutGrid, LogOut, Menu, Send, Settings, ShieldCheck,
  UsersRound, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type SyntheticEvent } from "react";
import { logOut } from "@/lib/account-actions";
import type { MenuInfo } from "@/lib/notices";
import { Logo, LogoMark } from "./logo";

type Item = { href: string; label: string; icon: LucideIcon; count?: number; countLabel?: string };

const cases = { href: "/cases", label: "Cases", icon: LayoutGrid };
const post = { href: "/post", label: "Post update", icon: Send };
const add = { href: "/cases/new", label: "New case", icon: FolderPlus };
const clients = { href: "/clients", label: "Clients", icon: ContactRound };

const rememberSize = (small: boolean) => {
  document.cookie = `nav=${small ? "small" : "wide"}; path=/; max-age=31536000; samesite=lax`;
};

/**
 * Laptops: a side panel that can fold down to icons. Tablets: always icons.
 * Phones: a bar at the thumb, and the full panel opens from Menu.
 */
export function LawyerNav({ team, admin, manyFirms, needUpdate, small: startSmall }: Pick<MenuInfo, "team" | "admin" | "manyFirms" | "needUpdate" | "small">) {
  const path = usePathname();
  const active = (href: string) => (href === "/cases" ? path.startsWith("/cases") && path !== add.href : path === href || path.startsWith(`${href}/`));
  const [small, setSmall] = useState(startSmall);
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);
  const drawer = useRef<HTMLDialogElement>(null);

  const groups: { title: string; items: Item[] }[] = [
    { title: "Overview", items: [{ ...cases, count: needUpdate, countLabel: needUpdate === 1 ? "needs an update" : "need an update" }, post, add, clients] },
    {
      title: "Your firm",
      items: [
        ...(team ? [{ href: "/team", label: "Team", icon: UsersRound }] : []),
        { href: "/credits", label: "Credits", icon: Coins },
        { href: "/privacy", label: "Privacy", icon: ShieldCheck },
      ],
    },
  ];
  const low: Item[] = [
    ...(admin ? [{ href: "/settings", label: "Settings", icon: Settings }] : []),
    ...(manyFirms ? [{ href: "/firms", label: "Switch firm", icon: ArrowLeftRight }] : []),
  ];

  /** The name of an icon, shown beside the folded panel. */
  const showTip = (e: SyntheticEvent<HTMLElement>, label: string) => {
    const box = e.currentTarget.closest("[data-nav]")?.getBoundingClientRect();
    if (!box || box.width > 100 || box.width === 0) return;
    const spot = e.currentTarget.getBoundingClientRect();
    setTip({ label, top: spot.top - box.top + spot.height / 2 });
  };
  const tips = (label: string) => ({
    onMouseEnter: (e: SyntheticEvent<HTMLElement>) => showTip(e, label),
    onFocus: (e: SyntheticEvent<HTMLElement>) => showTip(e, label),
    onMouseLeave: () => setTip(null),
    onBlur: () => setTip(null),
  });

  const row = "relative flex min-h-11 w-full items-center gap-3.5 rounded-xl text-sm font-medium transition-colors rail:justify-center rail:gap-0";
  const close = () => {
    drawer.current?.close();
    setTip(null);
  };

  const link = ({ href, label, icon: Icon, count, countLabel }: Item) => (
    <li key={href}>
      <Link
        href={href}
        onClick={close}
        {...tips(label)}
        aria-current={active(href) ? "page" : undefined}
        className={`${row} ${active(href) ? "font-semibold text-accent rail:bg-white/10" : "text-white/70 hover:text-white"}`}
      >
        {active(href) && <span className="absolute inset-y-2.5 -left-6 w-1 rounded-r-full bg-accent rail:-left-4.5" aria-hidden="true" />}
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        <span className="rail:sr-only">{label}</span>
        {!!count && (
          <span className="ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-rose px-1.5 text-xs font-bold text-ink rail:absolute rail:top-1.5 rail:right-1.5 rail:size-2 rail:min-w-0 rail:p-0 rail:text-[0px]">
            {count}<span className="sr-only"> {countLabel}</span>
          </span>
        )}
      </Link>
    </li>
  );

  const panel = (
    <>
      {groups.map((g) => (
        <div key={g.title} className="border-b border-white/15 py-5">
          <p className="mb-2 text-xs text-white/55 rail:hidden">{g.title}</p>
          <ul className="grid gap-1">{g.items.map(link)}</ul>
        </div>
      ))}
      <div className="mt-auto pt-5">
        <ul className="grid gap-1">{low.map(link)}</ul>
        <form action={logOut} className="mt-3 border-t border-white/15 pt-3">
          <button type="submit" {...tips("Log out")} className={`${row} text-white/70 hover:text-white`}>
            <LogOut className="size-5 shrink-0" aria-hidden="true" /> <span className="rail:sr-only">Log out</span>
          </button>
        </form>
      </div>
    </>
  );

  const tab = "relative flex min-h-13 flex-col items-center justify-center gap-1.5 rounded-xl text-[0.6875rem] font-medium whitespace-nowrap";

  return (
    <>
      <div
        data-nav={small ? "small" : "wide"}
        className={`sticky top-6 z-10 hidden h-[calc(100dvh-3rem)] w-20 shrink-0 md:block ${small ? "" : "lg:w-60"}`}
      >
        <nav aria-label="Main" className="flex h-full flex-col overflow-x-hidden overflow-y-auto rounded-card bg-ink p-6 text-white [scrollbar-width:none] rail:px-4.5">
          <div className="shrink-0 border-b border-white/15 pb-6">
            <Logo white className="w-full rail:hidden" />
            <LogoMark className="mx-auto hidden w-8 rail:block" />
          </div>
          {panel}
        </nav>
        <button
          type="button"
          aria-label={small ? "Make the menu wide" : "Make the menu small"}
          onClick={() => {
            setSmall(!small);
            rememberSize(!small);
          }}
          className="absolute top-20 -right-3.5 hidden size-7 place-items-center rounded-full border border-line bg-white shadow-sm hover:bg-head lg:grid"
        >
          {small ? <ChevronRight className="size-4" aria-hidden="true" /> : <ChevronLeft className="size-4" aria-hidden="true" />}
        </button>
        {tip && (
          <span
            aria-hidden="true"
            style={{ top: tip.top }}
            className="pointer-events-none absolute left-full ml-2 -translate-y-1/2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold whitespace-nowrap shadow-lg"
          >
            {tip.label}
          </span>
        )}
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-6 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-20 rounded-card bg-ink p-2 text-white shadow-xl md:hidden"
      >
        <ul className="grid grid-cols-5">
          {[cases, { ...post, label: "Post" }, add, clients].map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={active(href) ? "page" : undefined} className={`${tab} ${active(href) ? "text-accent" : "text-white/70"}`}>
                {active(href) && <span className="absolute -top-2 h-1 w-8 rounded-b-full bg-accent" aria-hidden="true" />}
                <Icon className="size-5" aria-hidden="true" /> {label}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()} className={`${tab} w-full text-white/70`}>
              <Menu className="size-5" aria-hidden="true" /> Menu
            </button>
          </li>
        </ul>
      </nav>

      <dialog
        ref={drawer}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-6 h-[calc(100dvh-3rem)] max-h-none w-72 max-w-[calc(100%-3rem)] rounded-card bg-ink text-white backdrop:bg-black/40 md:hidden"
      >
        <nav aria-label="Menu" className="flex min-h-full flex-col p-6">
          <div className="flex items-center justify-between gap-6 border-b border-white/15 pb-6">
            <Logo white className="min-w-0 flex-1" />
            <button type="button" aria-label="Close menu" onClick={close} className="-m-2.5 grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          {panel}
        </nav>
      </dialog>
    </>
  );
}
