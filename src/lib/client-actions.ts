"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendCode, tryProblem, type CodeRecord } from "./code-limits";
import { firmBySlug, firmOf } from "./members";
import { toNigerianPhone } from "./phone";
import { SAMPLE_CODE, store } from "./sample-store";
import { clientCasePath } from "./slug";
import { pendingPhone, rememberPhone, signInClient } from "./session";
import { newCode, sendLoginCode, smsReaches } from "./sms";

// How a client logs in: with the link in a message, or with their phone number.
// Both use the same code and the same limits, counted for each phone number.
// Nothing here may show whether a phone number or a link is real.

export type CodeState = { error?: string; notice?: string };

const START_AGAIN = "This took too long. Go back and enter your phone number again.";
const LIMIT = "You have asked for too many codes. Try again in an hour.";

/** `linkId` is null when the client typed their phone number. */
async function whoIsAsking(linkId: string | null) {
  if (linkId === null) {
    const pending = await pendingPhone();
    return pending && { key: pending.phone, ...pending };
  }
  const found = store.cases.find((c) => c.id === linkId);
  const phone = found && store.clients.find((c) => c.id === found.clientId)!.phone;
  // A made up link has limits too, so it behaves like a real one.
  return { key: phone ?? `link:${String(linkId).slice(0, 100)}`, phone: phone ?? null, firmId: found?.firmId ?? null };
}

/**
 * Saves the new code and texts it, only to a client of that firm. The text goes out after the
 * answer, so a real number never takes longer than a made up one.
 */
function giveCode(key: string, record: CodeRecord, phone: string | null, firmId: string | null) {
  const known = phone !== null && store.clients.some((c) => c.phone === phone && (!firmId || c.firmId === firmId));
  const code = known && smsReaches(phone) ? newCode() : undefined;
  store.codes.set(key, { ...record, code });
  if (code) after(() => sendLoginCode(phone!, code, firmId && firmOf(firmId).name));
}

export async function askForCode(_: CodeState, form: FormData): Promise<CodeState> {
  const phone = toNigerianPhone(String(form.get("phone") ?? ""));
  if (!phone) return { error: "Enter a Nigerian phone number, such as 0803 123 4567." };
  // The page they came from. Only ever makes what they see smaller.
  const firm = firmBySlug(form.get("firm"));
  const result = sendCode(store.codes.get(phone), Date.now());
  if (!("stop" in result)) giveCode(phone, result, phone, firm?.id ?? null);
  else if (result.stop === "limit") return { error: LIMIT };
  // Asked again within a minute: the last code still works, so carry on.
  await rememberPhone(phone, firm?.id ?? null);
  redirect(firm ? `/f/${firm.slug}/code` : "/client/code");
}

export async function checkCode(linkId: string | null, _: CodeState, form: FormData): Promise<CodeState> {
  const code = String(form.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 6) return { error: "Enter all 6 numbers." };
  const who = await whoIsAsking(linkId);
  if (!who) return { error: START_AGAIN };

  const now = Date.now();
  const sent = store.codes.get(who.key) ?? { sentAt: now, tries: 0, sends: [now] };
  store.codes.set(who.key, sent);
  const problem = tryProblem(sent, now);
  if (problem) return { error: problem };
  sent.tries += 1;

  // A number or link we do not know gives the same answer as a wrong code. So does a
  // number that is only with another firm, or this page would give that away.
  const mine = store.clients.filter((c) => c.phone === who.phone && (!who.firmId || c.firmId === who.firmId));
  // The sample code never works for a phone that gets real ones.
  const right = sent.code ?? (who.phone && smsReaches(who.phone) ? null : SAMPLE_CODE);
  if (mine.length === 0 || code !== right) return { error: "That code is not correct. Try again." };

  store.codes.delete(who.key);
  await signInClient(who.phone!);
  const slugOf = (c: (typeof mine)[number]) => firmOf(c.firmId).slug;
  if (linkId !== null) {
    const owner = store.cases.find((c) => c.id === linkId)!;
    redirect(clientCasePath(linkId, firmOf(owner.firmId).slug));
  }
  // A client with one case goes straight to it.
  if (mine.length > 1) redirect("/client/cases");
  const cases = store.cases.filter((c) => c.clientId === mine[0].id);
  redirect(cases.length === 1 ? clientCasePath(cases[0].id, slugOf(mine[0])) : `/f/${slugOf(mine[0])}/cases`);
}

/**
 * Called when someone opens the link in a message, because they never typed a number. It runs from the
 * page and not while the page is made, so apps that only preview links do not cost us an SMS.
 */
export async function openLink(linkId: string): Promise<CodeState> {
  const who = (await whoIsAsking(linkId))!;
  const last = store.codes.get(who.key);
  // Opened again: the code they have still works. No code means they only tried another firm's page.
  const has = last?.code || !who.phone || !smsReaches(who.phone);
  if (last && has && !tryProblem(last, Date.now())) return {};
  const result = sendCode(last, Date.now());
  if ("stop" in result) return result.stop === "limit" ? { error: LIMIT } : {};
  giveCode(who.key, result, who.phone, who.firmId);
  return {};
}

export async function resendCode(linkId: string | null): Promise<CodeState> {
  const who = await whoIsAsking(linkId);
  if (!who) return { error: START_AGAIN };
  const result = sendCode(store.codes.get(who.key), Date.now());
  if ("stop" in result) {
    return { error: result.stop === "wait" ? "Please wait a minute before you ask for another code." : LIMIT };
  }
  giveCode(who.key, result, who.phone, who.firmId);
  return { notice: linkId === null ? "If this number is with a law firm, we sent a new code." : "We sent a new code to your phone." };
}
