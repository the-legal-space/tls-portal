import "server-only";
import { cookies } from "next/headers";
import { count, naira, UPDATE_CREDITS, updatesIn, WARN_DAYS } from "@/config/plans";
import { clientOf, creditsOf, getLawyer, myFirms, ready, toRow } from "./data";
import { addDays, daysUntil, formatDate, lagosToday, untilLabel } from "./dates";
import { memberState, PAUSE_DAYS, teamCheckDue, userOf } from "./members";
import { initialsOf, store } from "./sample-store";
import { lawyerSession } from "./session";
import type { FirmNotice } from "./types";

type Me = NonNullable<Awaited<ReturnType<typeof lawyerSession>>>;
const DAY = 86_400_000;
const later = (iso: string, days: number) => new Date(Date.parse(iso) + days * DAY).toISOString();

/**
 * Worked out from the cases each time, so one goes away by itself once it is dealt with.
 * The key changes when there is something new to say, which makes it unread again.
 */
export function noticesFor({ user, firm, member }: Me): FirmNotice[] {
  const found: Omit<FirmNotice, "read">[] = [];
  for (const c of store.cases) {
    if (c.firmId !== firm.id) continue;
    const row = toRow(c);
    const href = `/cases/${c.id}`;
    const updates = store.updates.filter((u) => u.caseId === c.id && !u.removedAt);
    for (const u of updates) {
      const message = store.messages.find((m) => m.updateId === u.id);
      if (message?.status === "failed") {
        found.push({
          key: `failed:${message.id}`, kind: "failed", at: u.createdAt, href, title: "Message not delivered",
          text: `${clientOf(c).name} did not get the message about your update. Try again or call them.`,
        });
      }
    }
    if (row.needsUpdate) {
      const last = updates[0]?.createdAt ?? c.createdAt;
      found.push({
        key: `quiet:${c.id}:${last}`, kind: "quiet", at: later(last, 30), href: `/post?case=${c.id}`,
        title: "No update for 30 days", text: `${c.title}. Post a short update for ${clientOf(c).name}.`,
      });
    }
    if (row.courtSoon && row.nextCourtDate) {
      found.push({
        key: `court:${c.id}:${row.nextCourtDate}`, kind: "court", at: new Date(addDays(row.nextCourtDate, -7)).toISOString(), href,
        title: `Court ${untilLabel(row.nextCourtDate).toLowerCase()}`, text: `${c.title}, ${formatDate(row.nextCourtDate)}.`,
      });
    }
  }

  if (member.role === "admin") {
    const others = store.members.filter((m) => m.firmId === firm.id && m.userId !== user.id && !m.removedAt);
    for (const m of others) {
      const { name } = userOf(m.userId);
      if (memberState(m) === "paused") {
        const last = [m.allowedAt, m.lastLoginAt ?? m.allowedAt].sort()[1];
        found.push({
          key: `paused:${m.userId}:${last}`, kind: "team", at: later(last, PAUSE_DAYS), href: "/team",
          title: `${name} is paused`, text: `No login for ${PAUSE_DAYS} days. Let them back in, or remove them if they have left.`,
        });
      }
    }
    for (const a of store.activity) {
      if (a.action !== "join" || a.firmId !== firm.id || Date.now() - Date.parse(a.at) > 30 * DAY) continue;
      if (others.some((m) => m.userId === a.actorId)) {
        found.push({
          key: `join:${a.actorId}:${a.at}`, kind: "team", at: a.at, href: "/team",
          title: `${userOf(a.actorId).name} joined your team`, text: "If you do not know this person, remove them now.",
        });
      }
    }
    if (others.length > 0 && teamCheckDue(firm.teamCheckedAt)) {
      found.push({
        key: `check:${firm.teamCheckedAt}`, kind: "team", at: later(firm.teamCheckedAt, 30), href: "/team",
        title: "Check your team", text: "Do all your lawyers still work here?",
      });
    }
    const { state, plan, next, endsOn, lastPostDay, monthStart, left, auto } = creditsOf(firm);
    const say = (key: string, day: string, title: string, text: string) =>
      found.push({ key, kind: "credits", at: new Date(day).toISOString(), href: "/credits", title, text });
    if (!plan || !endsOn || !monthStart) {
      say("plan:none", firm.decidedAt ?? firm.createdAt, "Choose a plan", "Your lawyers can post updates once you have one.");
    } else if (state === "ended") {
      say(`plan:ended:${endsOn}`, addDays(lastPostDay, 1), "Your plan has ended", "Your credits have expired and you cannot post updates. Your clients can still see their cases. Renew to carry on.");
    } else {
      const renewed = store.payments.findLast((p) => p.firmId === firm.id && p.autoFor && p.status === "paid");
      if (renewed && Date.now() - Date.parse(renewed.paidAt!) < 14 * DAY) {
        found.push({
          key: `auto:paid:${renewed.id}`, kind: "credits", at: renewed.paidAt!, href: `/credits/receipt/${renewed.id}`,
          title: "Your plan was renewed", text: `We charged ${naira(renewed.amount)} to your card. Tap to see the receipt.`,
        });
      }
      if (auto?.failed) {
        say(`auto:failed:${endsOn}`, lagosToday(), "Your card did not work", state === "late"
          ? `We could not renew your plan. Pay by ${formatDate(lastPostDay)}${left > 0 ? ` to keep your ${count(left)} credits` : ""}.`
          : `We could not renew your plan. It is paid until ${formatDate(endsOn)}. Pay again so you can keep posting.`);
      } else if (auto && !next && state === "active") {
        if (daysUntil(endsOn) <= WARN_DAYS) {
          say(`auto:soon:${endsOn}`, addDays(endsOn, -WARN_DAYS), "Your plan renews soon", `We will charge ${naira(auto.amount)} to your card on ${formatDate(endsOn)}. You can turn this off on the Credits page.`);
        }
      } else if (state === "late") {
        say(`plan:late:${endsOn}`, endsOn, left > 0 ? "Renew to keep your credits" : "Renew your plan", left > 0 ? `You have ${count(left)} credits. They expire after ${formatDate(lastPostDay)}.` : `You cannot post until you renew.`);
      } else if (!next && daysUntil(endsOn) <= 5) {
        say(`plan:soon:${endsOn}`, addDays(endsOn, -5), "Your plan ends soon", `It is paid until ${formatDate(endsOn)}. Renew so you can keep posting and keep your credits.`);
      }
      if (left <= plan.credits / 10) {
        say(`credits:${monthStart}:${left < UPDATE_CREDITS ? "none" : "low"}`, monthStart,
          left < UPDATE_CREDITS ? "You have run out of credits" : "Your credits are low",
          left < UPDATE_CREDITS ? `An update needs ${UPDATE_CREDITS} and you have ${left}. Add more to post.` : `You have ${count(left)} left, about ${updatesIn(left)} updates.`);
      }
    }
  }

  const seen = store.noticesRead.get(`${user.id}:${firm.id}`);
  return found
    .map((n) => ({ ...n, read: seen?.has(n.key) ?? false }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function getNotices() {
  const me = await getLawyer();
  const { empty } = await ready();
  return empty ? [] : noticesFor(me);
}

/** For the nav and the top of every page. Never redirects, because it is on every page. */
export async function getMenu() {
  const session = await lawyerSession();
  if (!session) return null;
  const { user, firm, member } = session;
  return {
    person: { name: user.name, initials: initialsOf(user.name) },
    firmName: firm.name,
    admin: member.role === "admin",
    team: member.role === "admin" && firm.kind === "firm",
    manyFirms: myFirms(user.id).length > 1,
    needUpdate: store.cases.filter((c) => c.firmId === firm.id && toRow(c).needsUpdate).length,
    unread: noticesFor(session).filter((n) => !n.read).length,
    small: (await cookies()).get("nav")?.value === "small",
  };
}
export type MenuInfo = NonNullable<Awaited<ReturnType<typeof getMenu>>>;
