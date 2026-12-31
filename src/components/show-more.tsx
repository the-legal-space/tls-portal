"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { lightPill } from "./ui";

const STEP = 30;

/** Long lists open 30 at a time, so a big firm's page stays quick on a cheap phone. Search still looks at all of them. */
export function useShowMore<T>(items: T[]) {
  const [limit, setLimit] = useState(STEP);
  const left = items.length - limit;
  const more = left > 0 && (
    <button type="button" onClick={() => setLimit(limit + STEP)} className={`${lightPill} mt-6 w-full`}>
      Show {Math.min(left, STEP)} more <ChevronDown className="size-4" aria-hidden="true" />
    </button>
  );
  return { visible: items.slice(0, limit), more };
}
