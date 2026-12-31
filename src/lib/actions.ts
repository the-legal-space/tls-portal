"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { lagosToday } from "./dates";
import { product } from "@/config/product";
import { checkFiles } from "./files";
import { toNigerianPhone } from "./phone";
import { messageText, store } from "./sample-store";
import { lawyerSession } from "./session";
import { STATUS_LABELS, type CaseStatus } from "./types";
import { MAX_SECONDS, MAX_VOICE_BYTES, voiceType } from "./voice";

// Works on made up data only, until Supabase is connected.
// Every lawyer action checks the login itself, because actions can be called directly.

const LOGGED_OUT = "You have been logged out. Log in and try again.";
const now = () => new Date().toISOString();

export type CreateState = { status: "idle" } | { status: "error"; message: string } | { status: "created"; caseId: string };

export async function createCase(_: CreateState, form: FormData): Promise<CreateState> {
  const fail = (message: string): CreateState => ({ status: "error", message });
  const me = await lawyerSession();
  if (!me) return fail(LOGGED_OUT);
  const firmId = me.firm.id;

  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  const title = String(form.get("title") ?? "").trim().replace(/\s+/g, " ");
  const phone = toNigerianPhone(String(form.get("phone") ?? ""));
  if (!name || name.length > 120) return fail("Enter the client's name.");
  if (!phone) return fail("Enter a Nigerian phone number, such as 0803 123 4567.");
  if (!title || title.length > 200) return fail("Enter the case name.");
  if (form.get("consent") !== "yes") return fail("Tick the box once the client has agreed to get messages.");

  let client = store.clients.find((c) => c.firmId === firmId && c.phone === phone);
  if (client && client.name.toLowerCase() !== name.toLowerCase()) {
    return fail(`This number is already saved for ${client.name}. Check the number or use that name.`);
  }
  if (client && store.cases.some((c) => c.clientId === client!.id && c.title.toLowerCase() === title.toLowerCase())) {
    return fail("This client already has a case with that name.");
  }
  if (!client) {
    client = { id: randomUUID(), firmId, name, phone, consentedAt: now() };
    store.clients.push(client);
  }
  const caseId = randomUUID();
  store.cases.push({ id: caseId, firmId, clientId: client.id, title, status: "active", createdAt: now(), nextCourtDate: null });
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "add_case", caseId });
  revalidatePath("/", "layout");
  return { status: "created", caseId };
}

export async function setCaseStatus(caseId: string, status: CaseStatus): Promise<{ error?: string }> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const found = store.cases.find((c) => c.id === caseId && c.firmId === me.firm.id);
  if (!found || !Object.hasOwn(STATUS_LABELS, status)) return { error: "We could not change this." };
  found.status = status;
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "change_status", caseId });
  revalidatePath("/", "layout");
  return {};
}

export type PostState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "posted"; caseId: string; caseTitle: string; clientName: string; files: number; voice: boolean; credits: number };

export async function postUpdate(_: PostState, form: FormData): Promise<PostState> {
  const fail = (message: string): PostState => ({ status: "error", message });
  const me = await lawyerSession();
  if (!me) return fail(LOGGED_OUT);

  const body = String(form.get("body") ?? "").trim();
  const courtDate = String(form.get("courtDate") ?? "");
  const key = String(form.get("key") ?? "");
  // A browser sends one empty file with no name when nothing was picked.
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.name !== "");

  const found = store.cases.find((c) => c.firmId === me.firm.id && c.id === String(form.get("caseId") ?? ""));
  if (!found) return fail("Pick a case first.");
  if (!body) return fail("Write a short update or tap a ready one.");
  if (body.length > 1000) return fail("This update is too long. Make it shorter.");
  if (courtDate && (!/^\d{4}-\d{2}-\d{2}$/.test(courtDate) || Number.isNaN(Date.parse(courtDate)))) {
    return fail("Check the court date.");
  }
  if (courtDate && courtDate < lagosToday()) return fail("The next court date cannot be in the past.");
  const sound = form.get("voice");
  const voice = sound instanceof File && sound.size > 0 ? sound : null;
  const fileProblem = checkFiles(files);
  if (fileProblem) return fail(fileProblem);

  const contents = await Promise.all(files.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
  let recording = null;
  if (voice) {
    if (voice.size > MAX_VOICE_BYTES) return fail("This voice note is too big. Record a shorter one.");
    const bytes = new Uint8Array(await voice.arrayBuffer());
    const type = voiceType(bytes);
    const seconds = Math.round(Number(form.get("voiceSeconds")));
    if (!type || !(seconds >= 1 && seconds <= MAX_SECONDS)) return fail("We could not use this voice note. Record it again.");
    recording = { bytes, type, seconds };
  }
  // Decided here, never by the browser.
  const credits = recording ? product.voiceCredits : 1;
  const client = store.clients.find((c) => c.id === found.clientId)!;

  // The same form sent twice, for example on slow internet, posts only once.
  if (!store.postedKeys.has(key)) {
    store.postedKeys.add(key);
    const update = { id: randomUUID(), caseId: found.id, postedBy: me.user.id, body, createdAt: now(), credits, ...(courtDate && { courtDate, courtBefore: found.nextCourtDate }) };
    store.updates.unshift(update);
    if (recording) store.voices.push({ id: randomUUID(), updateId: update.id, caseId: found.id, ...recording });
    for (const file of contents) {
      store.documents.push({ id: randomUUID(), caseId: found.id, updateId: update.id, createdAt: update.createdAt, ...file });
    }
    if (courtDate) found.nextCourtDate = courtDate;
    // Fake sender: saves the message and sends nothing.
    store.messages.push({
      id: randomUUID(), updateId: update.id, clientId: client.id, text: messageText(me.firm.name), status: "queued",
    });
    store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "post_update", caseId: found.id });
    revalidatePath("/", "layout");
  }
  return { status: "posted", caseId: found.id, caseTitle: found.title, clientName: client.name, files: files.length, voice: voice !== null, credits };
}

/** The lawyer who posted it, or an admin. The words stay and the credits stay used. */
export async function deleteVoice(voiceId: string): Promise<{ error?: string }> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const voice = store.voices.find((v) => v.id === voiceId);
  const update = store.updates.find((u) => u.id === voice?.updateId);
  const found = store.cases.find((c) => c.id === voice?.caseId && c.firmId === me.firm.id);
  if (!voice || !update || !found) return { error: "We could not find this voice note." };
  if (update.removedAt) return { error: "This update was removed. Your firm keeps it as a record." };
  if (update.postedBy !== me.user.id && me.member.role !== "admin") {
    return { error: "Only the lawyer who posted this, or an admin, can delete it." };
  }
  voice.bytes = null;
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "delete_voice", caseId: found.id, voiceId });
  revalidatePath("/", "layout");
  return {};
}

/** Uses the same message row again, so one update never gets two messages. */
export async function retryMessage(updateId: string): Promise<{ error?: string }> {
  const me = await lawyerSession();
  if (!me) return { error: LOGGED_OUT };
  const message = store.messages.find((m) => m.updateId === updateId);
  const caseId = store.updates.find((u) => u.id === updateId && !u.removedAt)?.caseId;
  if (!store.cases.some((c) => c.id === caseId && c.firmId === me.firm.id)) return { error: "We could not send this." };
  if (message?.status === "failed") message.status = "queued";
  revalidatePath("/", "layout");
  return {};
}
