import "server-only";
import { addWrong, isLocked } from "./login-limits";
import { hashPassword, passwordMatches, store } from "./sample-store";

export const LOCKED = "Too many wrong tries. Wait 15 minutes, or use Forgot password.";

/** Checked for an email with no account too, so both take the same time. */
const nobody = hashPassword("nobody");

/**
 * The only place a password is checked. Counted for each email, known or not, so the
 * answer never shows whether there is an account.
 */
export function checkPassword(email: string, password: string): "ok" | "wrong" | "locked" {
  const key = email.toLowerCase().slice(0, 254);
  const now = Date.now();
  const tries = store.loginTries.get(key);
  if (isLocked(tries, now)) return "locked";
  const user = store.users.find((u) => u.email === key);
  const matches = passwordMatches(password.slice(0, 200), user?.password ?? nobody);
  if (user && matches) {
    store.loginTries.delete(key);
    return "ok";
  }
  store.loginTries.set(key, addWrong(tries, now));
  return "wrong";
}
