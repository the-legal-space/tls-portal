"use client";

import { WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

const listen = (change: () => void) => {
  window.addEventListener("online", change);
  window.addEventListener("offline", change);
  return () => {
    window.removeEventListener("online", change);
    window.removeEventListener("offline", change);
  };
};

/** Says so at once when the internet drops, before anyone taps Send. */
export function Offline() {
  const online = useSyncExternalStore(listen, () => navigator.onLine, () => true);
  return (
    <div role="status">
      {!online && (
        <p className="fixed inset-x-6 top-6 z-30 mx-auto flex max-w-md items-center gap-3 rounded-card bg-rose px-6 py-4 text-sm leading-relaxed font-semibold shadow-xl">
          <WifiOff className="size-5 shrink-0" aria-hidden="true" /> You are offline. Check your internet.
        </p>
      )}
    </div>
  );
}
