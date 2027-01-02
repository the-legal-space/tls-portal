// The rules for login codes, kept apart so they can be tested.

export const CODE_LIFE_MS = 5 * 60_000;
export const RESEND_WAIT_MS = 60_000;
export const MAX_TRIES = 5;
/** Without this, someone could ask for a new code every minute and guess all day. */
export const MAX_CODES_AN_HOUR = 5;
const HOUR = 60 * 60_000;

export type CodeRecord = { sentAt: number; tries: number; sends: number[];
  /** The code we sent by SMS. Missing in test mode, where the sample code works. */
  code?: string };

/** The new record, or why no code can be sent yet. */
export function sendCode(record: CodeRecord | undefined, now: number): CodeRecord | { stop: "wait" | "limit" } {
  if (record && now - record.sentAt < RESEND_WAIT_MS) return { stop: "wait" };
  const sends = (record?.sends ?? []).filter((at) => now - at < HOUR);
  if (sends.length >= MAX_CODES_AN_HOUR) return { stop: "limit" };
  return { sentAt: now, tries: 0, sends: [...sends, now] };
}

/** What is wrong with trying a code now, before we look at the code itself. */
export function tryProblem(record: CodeRecord, now: number): string | null {
  if (record.tries >= MAX_TRIES) return "Too many wrong tries. Ask for a new code.";
  if (now - record.sentAt > CODE_LIFE_MS) return "This code has expired. Ask for a new one.";
  return null;
}
