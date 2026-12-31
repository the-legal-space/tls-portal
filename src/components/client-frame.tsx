import type { ReactNode } from "react";
import { PageTitle, PoweredBy } from "./ui";

/** The frame for a client's login pages. No firm shows, because we do not know theirs yet. */
export function ClientEntry({ note, children }: { note: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-6 sm:justify-center">
      <PageTitle first="Hello," note={note}>welcome</PageTitle>
      {children}
      <div className="mt-auto sm:mt-0">
        <PoweredBy />
      </div>
    </main>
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
