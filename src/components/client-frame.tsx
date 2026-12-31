import type { ReactNode } from "react";
import { EntryFrame } from "./entry-page";
import { PageTitle, PoweredBy } from "./ui";

/** The frame for a client's login pages. No firm shows, because we do not know theirs yet. */
export function ClientEntry({ note, children }: { note: string; children: ReactNode }) {
  return (
    <EntryFrame first="See" line="what is happening in your case, any time.">
      <PageTitle first="Hello," note={note}>welcome</PageTitle>
      {children}
      <div className="mt-auto pt-6 lg:mt-0">
        <PoweredBy />
      </div>
    </EntryFrame>
  );
}

export function ClientLogOut() {
  return (
    <form action="/client/logout" method="post" className="shrink-0">
      <button type="submit" className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold hover:bg-head">
        Log out
      </button>
    </form>
  );
}
