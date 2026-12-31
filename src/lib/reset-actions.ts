"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import type { FormState } from "./account-actions";
import { sendCode } from "./code-limits";
import { passwordProblem } from "./password";
import { openReset, resetHash } from "./resets";
import { hashPassword, store } from "./sample-store";
import { endAllSessions } from "./session";

// Forgot password. Nothing here may show whether an email has an account.

const RESET_LIFE = 60 * 60_000;
const DEAD = "This link does not work any more. Ask for a new one.";

export type ForgotState = FormState & { testLink?: string };

export async function askForReset(_: ForgotState, form: FormData): Promise<ForgotState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Check your email address." };
  const key = `reset:${email}`;
  const sent = sendCode(store.codes.get(key), Date.now());
  if ("stop" in sent) {
    return { error: sent.stop === "wait" ? "Please wait a minute before you ask for another link." : "You have asked for too many links. Try again in an hour." };
  }
  store.codes.set(key, sent);

  const token = randomBytes(32).toString("base64url");
  const user = store.users.find((u) => u.email === email);
  // Not for our own staff. Their login approves firms, so it must not hang on one email.
  if (user && !user.isStaff) {
    for (const [hash, r] of store.resets) if (r.userId === user.id) store.resets.delete(hash);
    store.resets.set(resetHash(token), { userId: user.id, expiresAt: Date.now() + RESET_LIFE });
  }
  return {
    done: "If this email has an account, we sent it a link. The link works for 1 hour.",
    // Fake sender. Only for made up emails, which end in .test. An email with no account gets a
    // link too, and it opens nothing. Take this line out once real emails are sent.
    testLink: email.endsWith(".test") ? `/reset/${token}` : undefined,
  };
}

export async function resetPassword(token: string, _: FormState, form: FormData): Promise<FormState> {
  const reset = openReset(token);
  if (!reset) return { error: DEAD };
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const user = store.users.find((u) => u.id === reset.userId)!;
  store.resets.delete(resetHash(token));
  user.password = await hashPassword(password);
  store.loginTries.delete(user.email);
  // Whoever had the old password is out, on every phone and computer.
  endAllSessions(user.id);
  for (const m of store.members) {
    if (m.userId === user.id && !m.removedAt) {
      store.activity.push({ at: new Date().toISOString(), firmId: m.firmId, actor: "lawyer", actorId: user.id, action: "reset_password" });
    }
  }
  // They still log in, so a paused or removed lawyer stays out.
  redirect("/login?reset=1");
}
