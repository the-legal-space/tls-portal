import type { ReactNode } from "react";
import { Logo } from "./logo";
import { Bone, Loading, PageTitle } from "./ui";

/**
 * The frame for pages people see before they are inside a firm. On a phone the
 * wave is a strip at the top. On a laptop the card fills the screen with 24px
 * around it and the page does not scroll. A long form scrolls inside the card.
 */
export function EntryFrame({ first = "Post", line = "an update. Your client sees it on their phone.", children }: {
  /** The words on the wave panel. The first is in the italic serif. */
  first?: string; line?: string; children: ReactNode;
}) {
  return (
    <main className="wave flex min-h-dvh flex-col sm:items-center sm:justify-center sm:p-6 lg:h-dvh">
      <Logo white className="mx-6 mt-8 mb-12 w-52 sm:mx-0 sm:mt-2 sm:mb-8 sm:w-56 lg:hidden" />
      <div className="grid w-full flex-1 rounded-t-[2rem] bg-white sm:max-w-lg sm:flex-none sm:rounded-[2rem] lg:h-full lg:max-w-none lg:grid-cols-2 lg:grid-rows-1 lg:p-3">
        <div className="flex min-w-0 lg:overflow-y-auto">
          <div className="entry mx-auto flex w-full min-w-0 max-w-lg flex-col p-6 pt-8 sm:py-10 lg:my-auto lg:max-w-xl lg:p-6">{children}</div>
        </div>
        <div className="wave wave-panel hidden rounded-3xl lg:block">
          <div className="flex h-full flex-col justify-between p-10 text-white">
            <Logo white className="w-56" />
            <p className="max-w-sm text-2xl leading-snug font-semibold text-balance">
              <span className="font-serif text-[1.2em] font-normal italic">{first}</span> {line}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

export function EntryPage({ first, rest, note, children }: {
  first: string; rest: ReactNode; note: ReactNode; children?: ReactNode;
}) {
  return (
    <EntryFrame>
      <PageTitle first={first} note={note}>{rest}</PageTitle>
      {children}
    </EntryFrame>
  );
}

export function EntryLoading() {
  return <EntryFrame><Loading><Bone className="h-80" /></Loading></EntryFrame>;
}
