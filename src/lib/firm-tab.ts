import type { Metadata } from "next";
import { textOn } from "./colour";
import type { Firm } from "./types";

const badge = (letters: string, colour: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${colour}"/><text x="32" y="42" font-family="sans-serif" font-size="28" font-weight="700" text-anchor="middle" fill="${textOn(colour)}">${letters.replace(/[^\p{L}\p{N}]/gu, "")}</text></svg>`,
  )}`;

/**
 * The browser tab and the link preview on WhatsApp. They name the client's firm and
 * never us. Never put a case or client name here, because tabs and history are easy to see.
 */
export function firmTab(title: string, firm: Firm | null): Metadata {
  return {
    title: { absolute: firm ? `${title} | ${firm.name}` : title },
    icons: { icon: firm?.logo ?? badge(firm?.initials ?? "", firm?.colour ?? "#080808") },
  };
}
