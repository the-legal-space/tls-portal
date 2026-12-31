import type { ReactNode } from "react";
import { Logo } from "./logo";
import { PageTitle } from "./ui";

/** The frame for pages people see before they are inside a firm. */
export function EntryPage({ first, rest, note, wide = false, children }: {
  first: string; rest: ReactNode; note: ReactNode; wide?: boolean; children: ReactNode;
}) {
  return (
    <main className={`mx-auto flex min-h-dvh flex-col justify-center p-6 ${wide ? "max-w-xl" : "max-w-md"}`}>
      <Logo className="mb-10 w-56" />
      <PageTitle first={first} note={note}>{rest}</PageTitle>
      {children}
    </main>
  );
}
