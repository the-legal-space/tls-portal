import { Bell } from "lucide-react";
import Link from "next/link";
import type { MenuInfo } from "@/lib/notices";
import { Logo } from "./logo";

/** Phones: the logo, the bell and you. Wider screens: the bell and you, at the top right beside the page title. */
export function TopBar({ person, firmName, unread }: Pick<MenuInfo, "person" | "firmName" | "unread">) {
  return (
    <div className="mb-8 flex items-center justify-between gap-4 md:float-right md:mb-0 md:ml-6">
      <Link href="/cases" className="flex min-h-11 items-center md:hidden"><Logo className="text-xl" /></Link>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/notifications"
          aria-label={unread ? `Notifications, ${unread} new` : "Notifications"}
          className="relative grid size-11 place-items-center rounded-full border border-line bg-white hover:bg-head"
        >
          <Bell className="size-5" aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-canvas bg-danger px-1 text-[0.625rem] leading-none font-bold text-white" aria-hidden="true">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>
        <Link href="/profile" className="flex min-h-11 items-center gap-2.5 rounded-full border border-line bg-white p-1 hover:bg-head lg:pr-5">
          <span className="grid size-9 place-items-center rounded-full bg-ink text-xs font-bold text-white" aria-hidden="true">{person.initials}</span>
          <span className="max-w-44 text-xs leading-tight max-lg:sr-only">
            <span className="block truncate font-semibold">{person.name}</span>
            <span className="block truncate text-muted">{firmName}</span>
          </span>
          <span className="sr-only">Your profile</span>
        </Link>
      </div>
    </div>
  );
}
