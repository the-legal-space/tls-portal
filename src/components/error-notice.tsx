"use client";

import { darkPill, Notice } from "./ui";

export function ErrorNotice({ retry }: { retry: () => void }) {
  return (
    <Notice
      title="Something went wrong"
      action={
        <button type="button" onClick={() => retry()} className={darkPill}>
          Try again
        </button>
      }
    >
      We could not load this page. Check your internet and try again.
    </Notice>
  );
}
