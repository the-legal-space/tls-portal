"use client";

import { ErrorNotice } from "@/components/error-notice";
import "./globals.css";

/** Only shows when even the outer page fails, so it brings its own page. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Something went wrong</title>
        <main className="mx-auto max-w-md p-6"><ErrorNotice retry={retry} /></main>
      </body>
    </html>
  );
}
