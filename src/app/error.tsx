"use client";

import { ErrorNotice } from "@/components/error-notice";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-md px-6 pt-16">
      <ErrorNotice retry={retry} />
    </main>
  );
}
