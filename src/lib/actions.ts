"use server";

import { messageText } from "./message";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { postProblem } from "./credits";
import { creditsOf } from "./data";
import { addDays, isRealDay, lagosToday } from "./dates";
import { costOf } from "@/config/plans";
import { checkFiles } from "./files";
import { toNigerianPhone } from "./phone";
import { store } from "./sample-store";
import { lawyerSession } from "./session";
import { deliverUpdate, smsReaches } from "./sms";
import { STATUS_LABELS, type CaseStatus } from "./types";
import { MAX_SECONDS, MAX_VOICE_BYTES, voiceType } from "./voice";

// Works on made up data only, until Supabase is connected.
// Every lawyer action checks the login itself, because actions can be called directly.

const LOGGED_OUT = "You have been logged out. Log in and try again.";
const now = () => new Date().toISOString();

export type CreateState =
  | { status: "idle" }
  | {
    status: "error"; message: string;
    /** A client who is already saved and looks like this one. */
    match?: { id: string; name: string; phone: string };
    /** Same name, new number. The lawyer must say it is another person. */
    askIfOther?: boolean;
  }
  | { status: "created"; caseId?: string; clientId: string };

type CreateError = Extract<CreateState, { status: "error" }>;
type Me = NonNullable<Awaited<ReturnType<typeof lawyerSession>>>;

/** Checks a new client's details. The same person must never be saved twice. Nothing is saved here. */
function readClient(me: Me, form: FormData): CreateError | { name: string; phone: string; saved?: (typeof store.clients)[number] } {
  const fail = (message: string, more?: Partial<CreateError>): CreateError => ({ status: "error", message, ...more });
  const name = String(form.get("name") ?? "").trim().replace(/\s+/g, " ");
  const phone = toNigerianPhone(String(form.get("phone") ?? ""));
  if (!name || name.length > 120) return fail("Enter the client's name.");
  if (!phone) return fail("Enter a Nigerian phone number, such as 0803 123 4567.");
  const mine = store.clients.filter((c) => c.firmId === me.firm.id);
  const match = (c: (typeof mine)[number]) => ({ id: c.id, name: c.name, phone: c.phone });
  const saved = mine.find((c) => c.phone === phone);
  if (saved && saved.name.toLowerCase() !== name.toLowerCase()) {
    return fail(`This number is already saved for ${saved.name}. Check the number or use that client.`, { match: match(saved) });
  }
  if (form.get("consent") !== "yes") return fail("Tick the box once the client has agreed to get messages.");
  const twin = mine.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!saved && twin && form.get("other") !== "yes") {
    return fail(`You already have a client called ${twin.name}, with another number.`, { match: match(twin), askIfOther: true });
  }
  return { name, phone, saved };
}

function saveClient(me: Me, { name, phone }: { name: string; phone: string }) {
  const client = { id: randomUUID(), firmId: me.firm.id, name, phone, consentedAt: now() };
  store.clients.push(client);
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "add_client", aboutId: client.id });
  return client;
}

/** A client with no case yet. */
export async function createClient(_: CreateState, form: FormData): Promise<CreateState> {
  const me = await lawyerSession();
  if (!me) return { status: "error", message: LOGGED_OUT };
  const read = readClient(me, form);
  if ("status" in read) return read;
  if (read.saved) {
    const { id, name, phone } = read.saved;
    return { status: "error", message: `${name} is already one of your clients.`, match: { id, name, phone } };
  }
  const client = saveClient(me, read);
  revalidatePath("/", "layout");
  return { status: "created", clientId: client.id };
}

/** For a client who is already saved (clientId), or for a new one. */
export async function createCase(_: CreateState, form: FormData): Promise<CreateState> {
  const fail = (message: string): CreateState => ({ status: "error", message });
  const me = await lawyerSession();
  if (!me) return fail(LOGGED_OUT);
  const firmId = me.firm.id;

  const title = String(form.get("title") ?? "").trim().replace(/\s+/g, " ");
  const picked = form.get("clientId");
  let client: (typeof store.clients)[number] | undefined;
  let fresh: { name: string; phone: string } | null = null;
  if (picked !== null) {
    client = store.clients.find((c) => c.id === picked && c.firmId === firmId);
    if (!client) return fail("Pick a client first.");
  } else {
    const read = readClient(me, form);
    if ("status" in read) return read;
    client = read.saved;
    fresh = read;
  }
  if (!title || title.length > 200) return fail("Enter the case name.");
  if (client && store.cases.some((c) => c.clientId === client!.id && c.title.toLowerCase() === title.toLowerCase())) {
    return fail("This client already has a case with that name.");
  }
  client ??= saveClient(me, fresh!);
  const caseId = randomUUID();
  store.cases.push({ id: caseId, firmId, clientId: client.id, title, status: "active", createdAt: now(), nextCourtDate: null });
  store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "add_case", caseId });
  revalidatePath("/", "layout");
  return { status: "created", caseId, clientId: client.id };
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
  | { status: "posted"; caseId: string; caseTitle: string; clientName: string; files: number; voice: boolean; /** False in test mode, where the message is only saved. */ sending: boolean; credits: number };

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
  if (courtDate && !isRealDay(courtDate)) return fail("Check the court date.");
  if (courtDate && courtDate < lagosToday()) return fail("The next court date cannot be in the past.");
  // Nearly always a typing mistake, such as 2072 for 2027.
  if (courtDate > addDays(lagosToday(), 5 * 365)) return fail("This court date is more than 5 years away. Check the year.");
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
  const credits = costOf(recording !== null);
  const client = store.clients.find((c) => c.id === found.clientId)!;

  // The same form sent twice, for example on slow internet, posts only once.
  if (!store.postedKeys.has(key)) {
    // Checked here, in the same step as posting, so two lawyers cannot spend the same credits.
    const { state, left } = creditsOf(me.firm);
    const problem = postProblem(state, left, credits, me.member.role === "admin");
    if (problem) return fail(problem);
    store.postedKeys.add(key);
    const newCourt = courtDate !== "" && courtDate !== found.nextCourtDate;
    const update = { id: randomUUID(), caseId: found.id, postedBy: me.user.id, body, createdAt: now(), credits, ...(courtDate && { courtDate, courtBefore: found.nextCourtDate }) };
    store.updates.unshift(update);
    if (recording) store.voices.push({ id: randomUUID(), updateId: update.id, caseId: found.id, ...recording });
    for (const file of contents) {
      store.documents.push({ id: randomUUID(), caseId: found.id, updateId: update.id, createdAt: update.createdAt, ...file });
    }
    if (courtDate) found.nextCourtDate = courtDate;
    // Saved first and sent after the lawyer has their answer, so a failed SMS never blocks an update.
    const messageId = randomUUID();
    store.messages.push({
      id: messageId, updateId: update.id, clientId: client.id, text: messageText(me.firm.name, newCourt), status: "queued",
    });
    after(() => deliverUpdate(messageId));
    store.activity.push({ at: now(), firmId: me.firm.id, actor: "lawyer", actorId: me.user.id, action: "post_update", caseId: found.id });
    revalidatePath("/", "layout");
  }
  return { status: "posted", caseId: found.id, caseTitle: found.title, clientName: client.name, files: files.length, voice: voice !== null, sending: smsReaches(client.phone), credits };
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
  if (message?.status === "failed") {
    message.status = "queued";
    // Waits for Termii, so the lawyer sees at once if it failed again.
    await deliverUpdate(message.id);
  }
  revalidatePath("/", "layout");
  return {};
}
