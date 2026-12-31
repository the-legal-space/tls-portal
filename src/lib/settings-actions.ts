"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { FormState } from "./account-actions";
import { checkPassword, LOCKED } from "./check-password";
import { imageType, MAX_LOGO_BYTES } from "./images";
import { noticesFor } from "./notices";
import { passwordProblem } from "./password";
import { hashPassword, passwordMatches, store } from "./sample-store";
import { endOtherSessions, lawyerSession } from "./session";

// A lawyer's own details, the firm's look, and notifications.
// Every action checks who is asking, because actions can be called directly.

const LOGGED_OUT = "You have been logged out. Log in and try again.";
const log = (firmId: string, actorId: string, action: "change_name" | "change_password" | "end_sessions" | "change_look") =>
  store.activity.push({ at: new Date().toISOString(), firmId, actor: "lawyer", actorId, action });

/** One notification, or all of them. */
export async function markRead(key?: string): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const id = `${me.user.id}:${me.firm.id}`;
  // Keeps only the ones that still exist, so the list never grows for ever.
  const current = noticesFor(me);
  store.noticesRead.set(id, new Set(current.filter((n) => n.read || key === undefined || n.key === key).map((n) => n.key)));
  revalidatePath("/", "layout");
  return {};
}

export async function saveName(_: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  if (!name || name.length > 120) return { error: "Enter your full name." };
  me.user.name = name;
  log(me.firm.id, me.user.id, "change_name");
  revalidatePath("/", "layout");
  return { done: "Your name is saved." };
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const next = String(form.get("newPassword") ?? "");
  const result = await checkPassword(me.user.email, String(form.get("password") ?? ""));
  if (result === "locked") return { error: LOCKED };
  if (result === "wrong") return { error: "Your current password is not correct." };
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (await passwordMatches(next, me.user.password)) return { error: "Choose a password you are not using now." };
  me.user.password = await hashPassword(next);
  await endOtherSessions(me.user.id);
  log(me.firm.id, me.user.id, "change_password");
  revalidatePath("/profile");
  return { done: "Your password is changed. We logged you out everywhere else." };
}

export async function logOutOthers(): Promise<FormState> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  await endOtherSessions(me.user.id);
  log(me.firm.id, me.user.id, "end_sessions");
  revalidatePath("/profile");
  return {};
}

/** The firm's name is not here on purpose. We approved that name, so only our staff can change it. */
export async function saveLook(_: FormState, form: FormData): Promise<FormState> {
  const me = await lawyerSession();
  if (me?.member.role !== "admin") return { error: "Only your firm's admin can do this. Log in again if you are the admin." };
  const colour = String(form.get("colour") ?? "");
  if (!/^#[0-9a-f]{6}$/i.test(colour)) return { error: "Pick a colour." };
  const file = form.get("logo");
  let logo = form.get("removeLogo") === "yes" ? null : me.firm.logo;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_LOGO_BYTES) return { error: "This logo is too big. Use one under 1 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type) return { error: "Use a PNG, JPG or WebP picture for your logo." };
    logo = { id: randomUUID(), type, bytes };
  }
  me.firm.colour = colour.toUpperCase();
  me.firm.logo = logo;
  log(me.firm.id, me.user.id, "change_look");
  revalidatePath("/", "layout");
  return { done: "Saved. Your clients see it now." };
}
