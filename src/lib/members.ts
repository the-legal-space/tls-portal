import "server-only";
import { store, type SampleInvite, type SampleMember } from "./sample-store";

/** A lawyer who has not logged in for this long is paused until an admin lets them back in. */
export const PAUSE_DAYS = 30;
export const INVITE_DAYS = 3;
const DAY = 86_400_000;

export const firmOf = (id: string) => store.firms.find((f) => f.id === id)!;
/** Only a firm we approved has a page for its clients. */
export const firmBySlug = (slug: unknown) => store.firms.find((f) => f.slug === slug && f.status === "approved") ?? null;
export const userOf = (id: string) => store.users.find((u) => u.id === id)!;

const quiet = (m: SampleMember) => {
  const last = Math.max(Date.parse(m.allowedAt), Date.parse(m.lastLoginAt ?? m.allowedAt));
  return Date.now() - last >= PAUSE_DAYS * DAY;
};

/** Admins are never paused, so a firm cannot be locked out of its own cases. */
export function memberState(m: SampleMember): "active" | "paused" | "removed" {
  if (m.removedAt) return "removed";
  return m.role === "lawyer" && quiet(m) ? "paused" : "active";
}

/** People who can still manage the firm. */
export const activeAdmins = (firmId: string) =>
  store.members.filter((m) => m.firmId === firmId && m.role === "admin" && memberState(m) === "active");

export const teamCheckDue = (checkedAt: string) => Date.now() - Date.parse(checkedAt) >= 30 * DAY;

export function openInvite(token: string): SampleInvite | null {
  const invite = store.invites.find((i) => i.token === token);
  if (!invite || invite.closed || invite.expiresAt < Date.now()) return null;
  return firmOf(invite.firmId).status === "approved" ? invite : null;
}
