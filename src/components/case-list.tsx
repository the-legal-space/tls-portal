"use client";

import { CalendarDays, Check, CircleCheck, Clock, Eye, FolderPlus, Pause, Search, Send, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { agoLabel, formatDate, untilLabel } from "@/lib/dates";
import type { CaseRow } from "@/lib/types";
import { useShowMore } from "./show-more";
import { darkPill, Detail, Folder, FolderCard, lightPill, Notice, tones, type Tone } from "./ui";

type Filter = "all" | "court" | "quiet" | "concluded";
type CardFilter = { key: Filter; label: string; tone: Tone; match: (c: CaseRow) => boolean };

const isOpen = (c: CaseRow) => c.status !== "concluded";
const filters: CardFilter[] = [
  { key: "all", label: "Open cases", tone: "rose", match: isOpen },
  { key: "court", label: "Court soon", tone: "sky", match: (c) => c.courtSoon },
  { key: "quiet", label: "Need update", tone: "lilac", match: (c) => c.needsUpdate },
];

export function CaseList({ cases }: { cases: CaseRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const current = filters.find((f) => f.key === filter);
  const term = search.trim().toLowerCase();
  const shown = cases.filter(
    (c) => (current ? current.match(c) : !isOpen(c)) && `${c.title} ${c.clientName}`.toLowerCase().includes(term),
  );
  const { visible, more } = useShowMore(shown);

  return (
    <>
      {/* Open cases gets its own row on a phone, so no card is squeezed. */}
      <div className="mt-8 grid grid-cols-2 gap-6 max-[359px]:gap-4 md:grid-cols-3">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`min-w-0 rounded-card text-left max-md:first:col-span-2 ${tones[f.tone].tab} ${filter === f.key ? "ring-2 ring-ink" : ""}`}
          >
            <span className="block px-6 py-3.5 text-sm font-semibold whitespace-nowrap max-[389px]:px-5 max-[389px]:text-[0.8125rem]">{f.label}</span>
            <span className="flex items-center justify-between gap-2 rounded-card bg-white p-6 max-[389px]:px-5 md:py-8">
              <span className="text-3xl font-bold">{String(cases.filter(f.match).length).padStart(2, "0")}</span>
              <Folder tone={f.tone} className="w-10 md:w-14" />
            </span>
          </button>
        ))}
      </div>

      <div className="mt-10 mb-6 flex flex-wrap items-center justify-between gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4 max-md:w-full">
          <h2 className="text-lg font-semibold" aria-live="polite">
            {filter === "all" ? "Case list" : (current?.label ?? "Concluded")}
          </h2>
          <div role="group" aria-label="Show" className="flex gap-1 rounded-full bg-ink p-1">
            {[
              { label: "Open", on: filter !== "concluded", key: "all" as const },
              { label: "Concluded", on: filter === "concluded", key: "concluded" as const },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={t.on}
                onClick={() => setFilter(t.key)}
                className={`min-h-9 rounded-full px-4 text-xs font-semibold ${t.on ? "bg-white" : "text-white hover:bg-white/10"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-3 max-md:w-full">
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-white px-4 focus-within:border-ink max-md:flex-1 min-w-0 md:w-56">
          <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <span className="sr-only">Search cases</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted sm:text-sm"
          />
        </label>
        <Link href="/cases/new" className={`${darkPill} shrink-0 px-4 whitespace-nowrap`}>
          New case <FolderPlus className="size-4" aria-hidden="true" />
        </Link>
        </div>
      </div>

      {shown.length === 0 ? (
        <Notice
          title="No cases here"
          action={
            <button
              type="button"
              className={lightPill}
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
            >
              Show all cases
            </button>
          }
        >
          Nothing matches what you picked.
        </Notice>
      ) : (
        <>
          <ul className="grid gap-6 md:grid-cols-2 xl:hidden">
            {visible.map((c) => <li key={c.id} className="min-w-0"><CaseCard row={c} /></li>)}
          </ul>

          <div className="overflow-hidden rounded-card border border-line bg-white max-xl:hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-head text-xs">
                <tr>
                  {["Case", "Last update", "Next court date", "Status"].map((h) => (
                    <th key={h} className="px-3 py-4 font-medium first:pl-6">{h}</th>
                  ))}
                  <th className="py-4 pr-6 pl-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((c) => <CaseLine key={c.id} row={c} />)}
              </tbody>
            </table>
          </div>
          {more}
        </>
      )}
    </>
  );
}

/** One case on a phone or tablet. Its status is the folder tab. */
export function CaseCard({ row: c }: { row: CaseRow }) {
  const { tone, label, icon: Icon } = statusOf(c);
  return (
    <FolderCard fill tone={tone} title={label} side={<Icon className="size-4" aria-hidden="true" />}>
      <p className="text-lg leading-snug font-semibold break-words">
        <Link href={`/cases/${c.id}`} className="hover:underline">{c.title}</Link>
      </p>
      <p className="mt-1 text-sm text-muted">{c.clientName}</p>
      <dl className="my-6 grid gap-5 border-t border-line pt-6">
        <Detail label={c.lastUpdate ? `Last update, ${agoLabel(c.lastUpdate.createdAt).toLowerCase()}` : "Last update"}>
          <span className="line-clamp-2 leading-relaxed font-normal">{c.lastUpdate?.body ?? "No update yet"}</span>
        </Detail>
        <Detail label="Next court date">{c.nextCourtDate ? formatDate(c.nextCourtDate) : "Not set"}</Detail>
      </dl>
      <div className="mt-auto grid grid-cols-2 gap-3">
        <Link href={`/cases/${c.id}`} className={`${lightPill} px-3`}>
          View <Eye className="size-4" aria-hidden="true" />
          <span className="sr-only">{c.title}</span>
        </Link>
        <Link href={`/post?case=${c.id}`} className={`${darkPill} px-3`}>
          Update <Send className="size-4" aria-hidden="true" />
          <span className="sr-only">{c.title}</span>
        </Link>
      </div>
    </FolderCard>
  );
}

/** The same case as a line in the table on wide screens. */
function CaseLine({ row: c }: { row: CaseRow }) {
  const { tone, label } = statusOf(c);
  return (
    <tr>
      <td className="py-6 pr-3 pl-6">
        <Link href={`/cases/${c.id}`} className="leading-snug font-semibold hover:underline">{c.title}</Link>
        <p className="mt-1 text-muted">{c.clientName}</p>
      </td>
      <td className="max-w-56 px-3 py-6">
        <p className="line-clamp-2 leading-relaxed">{c.lastUpdate?.body ?? "No update yet"}</p>
        {c.lastUpdate && <p className="mt-1 text-xs text-muted">{agoLabel(c.lastUpdate.createdAt)}</p>}
      </td>
      <td className="px-3 py-6 whitespace-nowrap">{c.nextCourtDate ? formatDate(c.nextCourtDate) : "Not set"}</td>
      <td className="px-3 py-6">
        <span className={`inline-block rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap ${tones[tone].tab}`}>{label}</span>
      </td>
      <td className="py-6 pr-6 pl-3">
        <div className="flex gap-2">
          <Link href={`/cases/${c.id}`} className={`${lightPill} px-4`}>View<span className="sr-only"> {c.title}</span></Link>
          <Link href={`/post?case=${c.id}`} className={`${darkPill} px-4`}>Update<span className="sr-only"> {c.title}</span></Link>
        </div>
      </td>
    </tr>
  );
}

function statusOf(row: CaseRow): { tone: Tone; label: string; icon: LucideIcon } {
  if (row.status === "concluded") return { tone: "plain", label: "Concluded", icon: CircleCheck };
  if (row.status === "on_hold") return { tone: "lilac", label: "On hold", icon: Pause };
  if (row.needsUpdate) return { tone: "rose", label: "Needs update", icon: Clock };
  if (row.courtSoon && row.nextCourtDate) {
    return { tone: "sky", label: `Court ${untilLabel(row.nextCourtDate).toLowerCase()}`, icon: CalendarDays };
  }
  return { tone: "mint", label: "Up to date", icon: Check };
}
