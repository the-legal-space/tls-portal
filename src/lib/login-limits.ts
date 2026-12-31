// How many wrong passwords an email can have, kept apart so it can be tested.

export const MAX_WRONG_PASSWORDS = 5;
export const LOCK_MS = 15 * 60_000;

export type LoginTries = { wrong: number; lastAt: number };

/** Too many wrong tries, and the wait is not over. */
export const isLocked = (t: LoginTries | undefined, now: number) =>
  t !== undefined && t.wrong >= MAX_WRONG_PASSWORDS && now - t.lastAt < LOCK_MS;

/** Counts one more wrong try. Old ones are forgotten after the wait. */
export const addWrong = (t: LoginTries | undefined, now: number): LoginTries =>
  ({ wrong: t && now - t.lastAt < LOCK_MS ? t.wrong + 1 : 1, lastAt: now });
