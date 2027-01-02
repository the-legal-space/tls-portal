import { createHmac, timingSafeEqual } from "node:crypto";

// Termii's delivery reports, kept apart so they can be tested.
// https://developers.termii.com/events-and-reports

/** They sign the exact body they send, with HMAC SHA512 and our secret key. */
export function signatureMatches(body: string, signature: string | null, secret: string) {
  const right = Buffer.from(createHmac("sha512", secret).update(body).digest("hex"));
  const sent = Buffer.from((signature ?? "").toLowerCase());
  return sent.length === right.length && timingSafeEqual(sent, right);
}

/** Null for anything that is not a final answer about a message we sent. */
export function readReport(body: string): { providerId: string; status: "delivered" | "failed" } | null {
  let event: Record<string, unknown> | null;
  try { event = JSON.parse(body); } catch { return null; }
  if (!event || typeof event !== "object" || typeof event.message_id !== "string" || typeof event.status !== "string") return null;
  const said = event.status.toLowerCase();
  const status = /^(delivered|message delivered)/.test(said) ? "delivered"
    : /^(dnd active|message failed|failed|rejected|expired)/.test(said) ? "failed" : null;
  return status && { providerId: event.message_id, status };
}
