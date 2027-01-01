"use server";

import { product } from "@/config/product";
import { randomBytes, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, LOCKED } from "./check-password";
import { activeAdmins, firmOf, INVITE_DAYS, memberState, openInvite, userOf } from "./members";
import { passwordProblem } from "./password";
import { toNigerianPhone } from "./phone";
import { slugFor } from "./slug";
import { hashPassword, initialsOf, store, type SampleUser } from "./sample-store";
import { endSessions, lawyerSession, signInUser, signOutUser, staffSession, userSession } from "./session";

// Logging in, joining a firm, the team, and approving firms.
// Every action checks who is asking, because actions can be called directly.

export type FormState = { error?: string; done?: string };

const now = () => new Date().toISOString();
const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim().replace(/\s+/g, " ");
const emailOf = (form: FormData) => text(form, "email").toLowerCase();
const isEmail = (email: string) => email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// ------------------------------------------------------------- log in

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const email = emailOf(form);
  const result = await checkPassword(email, String(form.get("password") ?? ""));
  if (result === "locked") return { error: LOCKED };
  // The same answer for a wrong email and a wrong password.
  if (result === "wrong") return { error: "That email or password is not correct." };
  const user = store.users.find((u) => u.email === email)!;
  if (user.isStaff) {
    await signInUser(user.id, null);
    redirect("/admin");
  }

  const mine = store.members.filter((m) => m.userId === user.id && memberState(m) !== "removed");
  const usable = mine.filter((m) => memberState(m) === "active");
  if (usable.length === 0) {
    return {
      error: mine.length > 0
        ? "Your access is paused because you have not logged in for a while. Ask your firm's admin to let you back in."
        : "You are not on any firm's team. Ask your firm's admin to invite you.",
    };
  }
  // Approved firms first, then the one used last.
  usable.sort((a, b) =>
    Number(firmOf(b.firmId).status === "approved") - Number(firmOf(a.firmId).status === "approved")
    || (b.lastLoginAt ?? "").localeCompare(a.lastLoginAt ?? ""));
  await enterFirm(user, usable[0].firmId);
  const approved = usable.filter((m) => firmOf(m.firmId).status === "approved").length;
  redirect(approved > 1 ? "/firms" : "/cases");
}

/** Starts a login for one firm and writes down the time. The caller has checked they may enter. */
async function enterFirm(user: SampleUser, firmId: string) {
  store.members.find((m) => m.userId === user.id && m.firmId === firmId)!.lastLoginAt = now();
  store.activity.push({ at: now(), firmId, actor: "lawyer", actorId: user.id, action: "log_in" });
  await signInUser(user.id, firmId);
}

export async function chooseFirm(firmId: string) {
  const session = await userSession();
  if (!session) redirect("/login");
  const member = store.members.find((m) => m.userId === session.user.id && m.firmId === firmId);
  if (!member || memberState(member) !== "active" || firmOf(firmId).status !== "approved") redirect("/firms");
  await signOutUser();
  await enterFirm(session.user, firmId);
  revalidatePath("/", "layout");
  redirect("/cases");
}

export async function logOut() {
  await signOutUser();
  revalidatePath("/", "layout");
  redirect("/login");
}

// ------------------------------------------------------------ sign up

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const solo = form.get("kind") === "solo";
  const name = text(form, "name");
  const firmName = solo ? name : text(form, "firmName");
  const email = emailOf(form);
  const password = String(form.get("password") ?? "");
  const phone = toNigerianPhone(text(form, "phone"));
  const enrolment = text(form, "enrolment").toUpperCase();
  const cac = solo ? null : text(form, "cac").toUpperCase();

  if (!name || name.length > 120) return { error: "Enter your full name." };
  if (!firmName || firmName.length > 120) return { error: "Enter the name of your firm." };
  if (cac !== null && (cac.length < 4 || cac.length > 30)) return { error: "Enter your CAC registration number." };
  if (enrolment.length < 4 || enrolment.length > 30) return { error: "Enter your Supreme Court enrolment number." };
  if (!phone) return { error: "Enter a Nigerian phone number, such as 0803 123 4567." };
  if (!isEmail(email)) return { error: "Check your email address." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (form.get("terms") !== "yes") return { error: "Agree to the Terms to sign up." };
  const hash = await hashPassword(password);
  // After the wait, so the same form sent twice makes one account.
  if (store.users.some((u) => u.email === email)) return { error: "You cannot sign up with this email. If you have an account, log in." };

  const user = { id: randomUUID(), name, email, password: hash, isStaff: false };
  const firmId = randomUUID();
  store.users.push(user);
  // Always starts as pending. Only our staff can change that.
  store.firms.push({
    id: firmId, name: firmName, slug: slugFor(firmName, (s) => store.firms.some((f) => f.slug === s)), initials: initialsOf(firmName), colour: "#1A56DB", logo: null,
    kind: solo ? "solo" : "firm", status: "pending", createdAt: now(),
    contactId: user.id, contactPhone: phone, cacNumber: cac, enrolmentNumber: enrolment,
    checksDone: [], decidedAt: null, decidedBy: null, declineReason: null, teamCheckedAt: now(), autoRenew: null,
    terms: { at: now(), from: product.termsFrom },
  });
  store.members.push({ firmId, userId: user.id, role: "admin", lastLoginAt: null, allowedAt: now(), removedAt: null });
  store.activity.push({ at: now(), firmId, actor: "lawyer", actorId: user.id, action: "sign_up" });
  await enterFirm(user, firmId);
  redirect("/waiting");
}

// --------------------------------------------------------------- team

const NOT_ADMIN = "Only your firm's admin can do this. Log in again if you are the admin.";

async function adminSession() {
  const me = await lawyerSession();
  return me?.member.role === "admin" && me.firm.kind === "firm" ? me : null;
}

export async function inviteLawyer(_: FormState, form: FormData): Promise<FormState> {
  const me = await adminSession();
  if (!me) return { error: NOT_ADMIN };
  const email = emailOf(form);
  const role = form.get("role") === "admin" ? "admin" : "lawyer";
  if (!isEmail(email)) return { error: "Check the email address." };
  const user = store.users.find((u) => u.email === email);
  if (user?.isStaff) return { error: "This email cannot be invited." };
  if (user && store.members.some((m) => m.firmId === me.firm.id && m.userId === user.id && !m.removedAt)) {
    return { error: `${user.name} is already on your team.` };
  }
  // A new invite replaces the old one, so only one link works at a time.
  for (const i of store.invites) if (i.firmId === me.firm.id && i.email === email) i.closed = true;
  store.invites.push({
    id: randomUUID(), token: randomBytes(32).toString("base64url"), firmId: me.firm.id,
    email, role, expiresAt: Date.now() + INVITE_DAYS * 86_400_000, closed: false,
  });
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "invite" });
  revalidatePath("/team");
  return { done: `Invite ready for ${email}. It works for ${INVITE_DAYS} days.` };
}

export async function cancelInvite(inviteId: string): Promise<FormState> {
  const me = await adminSession();
  if (!me) return { error: NOT_ADMIN };
  const invite = store.invites.find((i) => i.id === inviteId && i.firmId === me.firm.id);
  if (!invite) return { error: "We could not find this invite." };
  invite.closed = true;
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "cancel_invite" });
  revalidatePath("/team");
  return {};
}

export async function removeMember(userId: string): Promise<FormState> {
  const me = await adminSession();
  if (!me) return { error: NOT_ADMIN };
  if (userId === me.user.id) return { error: "You cannot remove yourself. Ask another admin." };
  const member = store.members.find((m) => m.firmId === me.firm.id && m.userId === userId && !m.removedAt);
  if (!member) return { error: "This person is not on your team." };
  if (member.role === "admin" && activeAdmins(me.firm.id).length < 2) return { error: "Your firm needs at least one admin." };
  member.removedAt = now();
  // It is their card, so it must not be charged once they have left.
  if (me.firm.autoRenew?.turnedOnBy === userId) me.firm.autoRenew = null;
  endSessions(userId, me.firm.id);
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "remove_member", aboutId: userId });
  revalidatePath("/team");
  return {};
}

/** For someone paused after a long break. A removed person needs a new invite. */
export async function restoreMember(userId: string): Promise<FormState> {
  const me = await adminSession();
  if (!me) return { error: NOT_ADMIN };
  const member = store.members.find((m) => m.firmId === me.firm.id && m.userId === userId);
  if (!member || memberState(member) !== "paused") return { error: "This person is not paused." };
  member.allowedAt = now();
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "restore_member", aboutId: userId });
  revalidatePath("/team");
  return {};
}

export async function confirmTeam(): Promise<FormState> {
  const me = await adminSession();
  if (!me) return { error: NOT_ADMIN };
  me.firm.teamCheckedAt = now();
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "check_team" });
  revalidatePath("/", "layout");
  return {};
}

/** The email, firm and role come from the invite, never from the form. */
export async function acceptInvite(token: string, _: FormState, form: FormData): Promise<FormState> {
  const invite = openInvite(token);
  const dead = { error: "This invite does not work any more. Ask your firm's admin for a new one." };
  if (!invite) return dead;
  const password = String(form.get("password") ?? "");
  let user = store.users.find((u) => u.email === invite.email);
  if (user) {
    const result = await checkPassword(user.email, password);
    if (result === "locked") return { error: LOCKED };
    if (user.isStaff || result === "wrong") return { error: "That password is not correct." };
  } else {
    const name = text(form, "name");
    if (!name || name.length > 120) return { error: "Enter your full name." };
    const problem = passwordProblem(password);
    if (problem) return { error: problem };
    const hash = await hashPassword(password);
    // It may have been used or cancelled while we waited.
    if (!openInvite(token) || store.users.some((u) => u.email === invite.email)) return dead;
    user = { id: randomUUID(), name, email: invite.email, password: hash, isStaff: false };
    store.users.push(user);
  }
  if (!openInvite(token)) return dead;
  invite.closed = true;
  const { firmId, role } = invite;
  const joined = { role, lastLoginAt: null, allowedAt: now(), removedAt: null };
  const before = store.members.find((m) => m.firmId === firmId && m.userId === user.id);
  if (before) Object.assign(before, joined);
  else store.members.push({ firmId, userId: user.id, ...joined });
  store.activity.push({ at: now(), firmId, actor: "lawyer", actorId: user.id, action: "join" });
  await signOutUser();
  await enterFirm(user, firmId);
  revalidatePath("/", "layout");
  redirect("/cases");
}

// ---------------------------------------------- our staff approve firms

export async function decideFirm(firmId: string, _: FormState, form: FormData): Promise<FormState> {
  const staff = await staffSession();
  if (!staff) return { error: "Log in again to do this." };
  const firm = store.firms.find((f) => f.id === firmId);
  if (!firm || firm.status !== "pending") return { error: "This has already been decided." };

  if (form.get("decision") === "approve") {
    const needed = firm.kind === "solo" ? ["enrolment", "call"] : ["cac", "enrolment", "call"];
    const done = form.getAll("check").map(String);
    if (!needed.every((c) => done.includes(c))) return { error: "Do every check and tick it before you approve." };
    firm.status = "approved";
    firm.checksDone = needed;
    firm.declineReason = null;
  } else {
    const reason = text(form, "reason");
    if (!reason) return { error: "Write a short reason. The firm will see it." };
    if (reason.length > 300) return { error: "Make the reason shorter." };
    firm.status = "declined";
    firm.declineReason = reason;
  }
  firm.decidedAt = now();
  firm.decidedBy = userOf(staff.id).id;
  firm.teamCheckedAt = now();
  store.activity.push({
    at: now(), firmId, actor: "staff", actorId: staff.id,
    action: firm.status === "approved" ? "approve_firm" : "decline_firm",
  });
  revalidatePath("/admin");
  return {};
}
