import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { firmOf, memberState, userOf } from "./members";
import { store } from "./sample-store";

// Sample sign in. Supabase replaces this file.

const CLIENT = "client_session";
const LAWYER = "lawyer_session";
const PHONE = "client_phone";
const DAY = 24 * 60 * 60;
const CLIENT_LIFE = 30 * DAY;
/** Long enough to wait for a slow SMS and ask for another. */
const PHONE_LIFE = 30 * 60;
/** Short on purpose. Lawyers can see every case in the firm. */
const LAWYER_LIFE = 7 * DAY;

async function start(name: string, seconds: number) {
  const token = randomUUID();
  (await cookies()).set(name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: seconds,
    path: "/",
  });
  return { token, expiresAt: Date.now() + seconds * 1000 };
}

async function read<T extends { expiresAt: number }>(name: string, sessions: Map<string, T>) {
  await connection();
  const token = (await cookies()).get(name)?.value;
  const session = token ? sessions.get(token) : undefined;
  return session && session.expiresAt > Date.now() ? session : null;
}

/** They proved this phone number with a code. */
export async function signInClient(phone: string) {
  const { token, expiresAt } = await start(CLIENT, CLIENT_LIFE);
  store.clientSessions.set(token, { phone, expiresAt });
  const jar = await cookies();
  store.phoneLogins.delete(jar.get(PHONE)?.value ?? "");
  jar.delete(PHONE);
}

export async function signOutClient() {
  const jar = await cookies();
  store.clientSessions.delete(jar.get(CLIENT)?.value ?? "");
  jar.delete(CLIENT);
}

/** The number a client typed, kept on our side until they enter the code. Never in the web address. */
export async function rememberPhone(phone: string, firmId: string | null) {
  const { token, expiresAt } = await start(PHONE, PHONE_LIFE);
  store.phoneLogins.set(token, { phone, firmId, expiresAt });
}

export const pendingPhone = () => read(PHONE, store.phoneLogins);

export async function signInUser(userId: string, firmId: string | null) {
  const { token, expiresAt } = await start(LAWYER, LAWYER_LIFE);
  store.lawyerSessions.set(token, { userId, firmId, expiresAt });
}

export async function signOutUser() {
  const jar = await cookies();
  store.lawyerSessions.delete(jar.get(LAWYER)?.value ?? "");
  jar.delete(LAWYER);
}

/** Ends every login this person has to this firm, on every phone and computer. */
export function endSessions(userId: string, firmId: string) {
  for (const [token, s] of store.lawyerSessions) {
    if (s.userId === userId && s.firmId === firmId) store.lawyerSessions.delete(token);
  }
}

/** Logs this person out of every firm, everywhere. */
export function endAllSessions(userId: string) {
  for (const [token, s] of store.lawyerSessions) if (s.userId === userId) store.lawyerSessions.delete(token);
}

/** Logs this person out everywhere except the phone or computer they are using now. */
export async function endOtherSessions(userId: string) {
  const here = (await cookies()).get(LAWYER)?.value;
  for (const [token, s] of store.lawyerSessions) {
    if (s.userId === userId && token !== here) store.lawyerSessions.delete(token);
  }
}

/** True when this browser was logged in before, so we can say why they must log in again. */
export const wasLoggedIn = async () => (await cookies()).has(LAWYER);

/** Ends itself when no firm has this number any more, for example after a lawyer corrects it. */
export async function clientSession() {
  const session = await read(CLIENT, store.clientSessions);
  return session && store.clients.some((c) => c.phone === session.phone) ? session : null;
}

/** Who is logged in. Says nothing about what they may see. */
export async function userSession() {
  const session = await read(LAWYER, store.lawyerSessions);
  return session && { user: userOf(session.userId), firmId: session.firmId };
}

/**
 * The lawyer and the firm they may see right now. Checked again on every page and
 * action, so removing someone or not approving a firm takes effect at once.
 */
export async function lawyerSession() {
  const session = await userSession();
  if (!session?.firmId) return null;
  const member = store.members.find((m) => m.userId === session.user.id && m.firmId === session.firmId);
  const firm = firmOf(session.firmId);
  if (!member || memberState(member) !== "active" || firm.status !== "approved") return null;
  return { user: session.user, firm, member };
}

export async function staffSession() {
  const session = await userSession();
  return session?.user.isStaff ? session.user : null;
}
