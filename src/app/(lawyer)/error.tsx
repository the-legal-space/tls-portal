"use client";

import { ErrorNotice } from "@/components/error-notice";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorNotice retry={retry} />;
}
