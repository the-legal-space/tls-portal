"use client";

import { CalendarDays, ChevronRight, Clock, Coins, MessageSquareWarning, UsersRound } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { agoLabel } from "@/lib/dates";
import { safely } from "@/lib/safely";
import { markRead } from "@/lib/settings-actions";
import type { FirmNotice } from "@/lib/types";
import { FolderCard, lightPill, tones, type Tone } from "./ui";

const looks = {
  failed: { icon: MessageSquareWarning, tone: "rose" },
  quiet: { icon: Clock, tone: "lilac" },
  court: { icon: CalendarDays, tone: "sky" },
  team: { icon: UsersRound, tone: "mint" },
  credits: { icon: Coins, tone: "mint" },
} as const;

export function NoticeList({ notices }: { notices: FirmNotice[] }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const fresh = notices.filter((n) => !n.read);
  const old = notices.filter((n) => n.read);

  const list = (items: FirmNotice[], tone: Tone, title: string) => (
    <FolderCard tone={tone} title={title}>
      <ul className="-my-6 divide-y divide-line">
        {items.map((n) => {
          const { icon: Icon, tone: colour } = looks[n.kind];
          return (
            <li key={n.key}>
              {/* Opening one also marks it as read. If that fails, it only stays new. */}
              <Link href={n.href} onClick={() => !n.read && void safely(markRead(n.key))} className="group flex items-start gap-4 py-6">
                <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tones[n.read ? "plain" : colour].tab}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold break-words group-hover:underline">{n.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed break-words text-muted">{n.text}</span>
                  <span className="mt-2 block text-xs text-muted">{agoLabel(n.at)}</span>
                </span>
                <ChevronRight className="mt-3 size-4 shrink-0 text-muted" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </FolderCard>
  );

  return (
    <div className="grid gap-6">
      {fresh.length > 0 && (
        <>
          {list(fresh, "sky", `New (${fresh.length})`)}
          {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setError((await safely(markRead())).error))}
            className={`${lightPill} w-full sm:w-auto sm:justify-self-start`}
          >
            {pending ? "Please wait" : "Mark all as read"}
          </button>
        </>
      )}
      {old.length > 0 && list(old, "plain", "Read")}
    </div>
  );
}
