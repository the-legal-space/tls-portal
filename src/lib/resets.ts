import "server-only";
import { createHash } from "node:crypto";
import { store } from "./sample-store";

export const resetHash = (token: string) => createHash("sha256").update(String(token)).digest("hex");

/** Null for a used, expired or made up link. They all look the same. */
export function openReset(token: string) {
  const reset = store.resets.get(resetHash(token));
  return reset && reset.expiresAt > Date.now() ? reset : null;
}
