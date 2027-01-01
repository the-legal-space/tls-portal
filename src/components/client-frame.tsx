import type { ReactNode } from "react";
import { textOn } from "@/lib/colour";
import type { Firm } from "@/lib/types";
import { EntryFrame } from "./entry-page";
import { FirmBadge } from "./firm-badge";
import { Bone, ClientFooter, Loading, PageTitle } from "./ui";

/**
 * The frame for a client's login pages, in their firm's name and colour. With no
 * firm it stays plain. It never shows our logo: to a client this is their firm.
 */
export function ClientEntry({ firm, note, children }: { firm: Firm | null; note: string; children: ReactNode }) {
  return (
    <EntryFrame
      first="See"
      line="what is happening in your case, any time."
      look={firm ? { colour: firm.colour, text: textOn(firm.colour) } : undefined}
      brand={firm ? (
        // On white, so a logo of any colour can be read.
        <div className="w-fit max-w-full rounded-2xl bg-white px-4 py-3 text-ink"><FirmBadge firm={firm} /></div>
      ) : (
        <p className="text-lg font-semibold">Client Portal</p>
      )}
    >
      <PageTitle first="Hello," note={note}>welcome</PageTitle>
      {children}
      <div className="mt-auto pt-6 lg:mt-0">
        <ClientFooter />
      </div>
    </EntryFrame>
  );
}

/** While we look up the firm. Plain, so no other brand flashes up first. */
export function ClientEntryLoading() {
  return <main className="mx-auto max-w-lg p-6 pt-16"><Loading><Bone className="h-14 w-56" /><Bone className="mt-8 h-56" /></Loading></main>;
}

/** Goes back to the login page of the firm they were looking at. */
export function ClientLogOut({ firm }: { firm: string | null }) {
  return (
    <form action="/client/logout" method="post" className="shrink-0">
      {firm && <input type="hidden" name="firm" value={firm} />}
      <button type="submit" className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-head">
        Log out
      </button>
    </form>
  );
}
