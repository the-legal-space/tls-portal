"use client";

import { ChevronRight, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { matchesClient } from "@/lib/find-client";
import { showPhone } from "@/lib/phone";
import type { ClientRow } from "@/lib/types";
import { useShowMore } from "./show-more";
import { darkPill, FolderCard, lightPill, Notice } from "./ui";

export function ClientList({ clients }: { clients: ClientRow[] }) {
  const [search, setSearch] = useState("");
  const shown = clients.filter((c) => matchesClient(c, search));
  const { visible, more } = useShowMore(shown);
  return (
    <>
      <div className="mb-6 flex gap-3">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-line bg-white px-4 focus-within:border-ink md:max-w-sm">
          <Search className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <span className="sr-only">Search by name, phone number or case</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted sm:text-sm"
          />
        </label>
        <Link href="/clients/new" className={`${darkPill} shrink-0 px-4 whitespace-nowrap md:ml-auto`}>
          <span className="max-[359px]:sr-only">Add client</span> <UserPlus className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {shown.length === 0 ? (
        <Notice title="No clients found" action={<button type="button" className={lightPill} onClick={() => setSearch("")}>Show all clients</button>}>
          Check the spelling, or search with their phone number.
        </Notice>
      ) : (
        <>
        <FolderCard tone="sky" title={<span aria-live="polite">{shown.length === 1 ? "1 client" : `${shown.length} clients`}</span>} side="A to Z">
          <ul className="-my-6 divide-y divide-line">
            {visible.map((c) => (
              <li key={c.id}>
                <Link href={`/clients/${c.id}`} className="group flex items-center gap-4 py-5">
                  <span className="min-w-0 flex-1 @2xl:grid @2xl:grid-cols-[1.2fr_1fr_1.2fr] @2xl:items-center @2xl:gap-6">
                    <span className="block font-semibold break-words group-hover:underline">{c.name}</span>
                    <span className="mt-1 block text-sm text-muted @2xl:mt-0">{showPhone(c.phone)}</span>
                    <span className="mt-1 block text-sm text-muted @2xl:mt-0">{caseCount(c)}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </FolderCard>
        {more}
        </>
      )}
    </>
  );
}

function caseCount({ caseTitles, openCases, needUpdate }: ClientRow) {
  if (caseTitles.length === 0) return "No case yet";
  if (openCases === 0) return caseTitles.length === 1 ? "1 concluded case" : `${caseTitles.length} concluded cases`;
  const open = openCases === 1 ? "1 open case" : `${openCases} open cases`;
  if (needUpdate === 0) return open;
  if (openCases === 1) return `${open}, needs an update`;
  return `${open}, ${needUpdate} ${needUpdate === 1 ? "needs" : "need"} an update`;
}
