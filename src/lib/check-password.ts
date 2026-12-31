import "server-only";
import { addWrong, isLocked } from "./login-limits";
import { hashAtStart, passwordMatches, store } from "./sample-store";

export const LOCKED = "Too many wrong tries. Wait 15 minutes, or use Forgot password.";

/** Checked for an email with no account too, so both take the same time. */
const nobody = hashAtStart("nobody");

/**
 * The only place a password is checked. Counted for each email, known or not, so the
 * answer never shows whether there is an account.
 */
export async function checkPassword(email: string, password: string): Promise<"ok" | "wrong" | "locked"> {
  const key = email.toLowerCase().slice(0, 254);
  const now = Date.now();
  const tries = store.loginTries.get(key);
  if (isLocked(tries, now)) return "locked";
  const user = store.users.find((u) => u.email === key);
  // Counted before the check, so many guesses sent together cannot slip past the limit.
  store.loginTries.set(key, addWrong(tries, now));
  const saved = user?.password ?? nobody;
  const matches = await passwordMatches(password.slice(0, 200), saved);
  // The password may have been changed while we were checking.
  if (!user || !matches || user.password !== saved) return "wrong";
  store.loginTries.delete(key);
  return "ok";
}
