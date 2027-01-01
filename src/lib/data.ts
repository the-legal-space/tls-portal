import "server-only";
import { headers } from "next/headers";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { count, planOf } from "@/config/plans";
import { product } from "@/config/product";
import { autoStanding, creditsLeft, lotsFrom, planStanding, type Payment } from "./credits";
import { addDays, addMonths, daysSince, daysUntil, formatDate, lagosToday } from "./dates";
import { loginButtonCode } from "./login-button";
import { firmBySlug, firmOf, INVITE_DAYS, memberState, openInvite, PAUSE_DAYS, teamCheckDue, userOf } from "./members";
import { samplePdf, store, type SampleCase, type SampleFirm } from "./sample-store";
import { clientCasePath } from "./slug";
import { clientSession, lawyerSession, staffSession, userSession, wasLoggedIn } from "./session";
import type {
  CaseDocument, CaseRow, ClientCase, ClientCaseRow, ClientPageInfo, ClientRow, FirmApplication, LawyerCase, TeamInvite, TeamMember, Update,
} from "./types";

const QUIET_DAYS = 30;
const SOON_DAYS = 7;

/**
 * Lets us look at the loading, empty and error states on purpose:
 * SAMPLE_STATE=slow npm run dev (or empty, or error).
 */
export async function ready() {
  await connection();
  const state = process.env.SAMPLE_STATE;
  if (state === "slow") await new Promise((r) => setTimeout(r, 4000));
  if (state === "error") throw new Error("Sample error");
  return { empty: state === "empty" };
}

export const clientOf = (c: SampleCase) => store.clients.find((x) => x.id === c.clientId)!;

/** Only what a client may know about the firm. */
const publicFirm = (id: string) => {
  const { name, slug, initials, colour, logo } = firmOf(id);
  return { id, name, slug, initials, colour, logo: logo && `/logo/${logo.id}` };
};

const upcoming = (c: SampleCase) =>
  c.status !== "concluded" && c.nextCourtDate && daysUntil(c.nextCourtDate) >= 0 ? c.nextCourtDate : null;

/** Files and voice notes go away with their update. */
const isRemoved = (updateId: string | null) => store.updates.some((u) => u.id === updateId && u.removedAt);

/** What the client may see now. */
const latestUpdate = (caseId: string) => store.updates.find((u) => u.caseId === caseId && !u.removedAt);

const documentsOf = (caseId: string): CaseDocument[] =>
  store.documents
    .filter((d) => d.caseId === caseId && !isRemoved(d.updateId))
    .map(({ id, name, createdAt }) => ({ id, name, createdAt }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Removed ones only for the firm's own record. Never pass true on a client page. */
const updatesOf = (caseId: string, withRemoved = false): Update[] =>
  store.updates
    .filter((u) => u.caseId === caseId && (withRemoved || !u.removedAt))
    .map(({ id, body, createdAt, editedAt }) => ({
      id, body, createdAt, editedAt: editedAt ?? null,
      files: store.documents.filter((d) => d.updateId === id).map((d) => ({ id: d.id, name: d.name, createdAt: d.createdAt })),
      voice: voiceOf(id),
    }));

const voiceOf = (updateId: string) => {
  const found = store.voices.find((v) => v.updateId === updateId && v.bytes);
  return found ? { id: found.id, seconds: found.seconds } : null;
};

export function toRow(c: SampleCase): CaseRow {
  const last = latestUpdate(c.id);
  const court = upcoming(c);
  return {
    id: c.id,
    title: c.title,
    clientName: clientOf(c).name,
    status: c.status,
    lastUpdate: last ? { body: last.body, createdAt: last.createdAt } : null,
    nextCourtDate: court,
    needsUpdate: c.status === "active" && daysSince(last?.createdAt ?? c.createdAt) >= QUIET_DAYS,
    courtSoon: court !== null && daysUntil(court) <= SOON_DAYS,
  };
}

/** Every lawyer page starts here. Sends anyone who is not signed in to the login page. */
export async function getLawyer() {
  const session = await lawyerSession();
  if (session) return session;
  const person = await userSession();
  if (person?.user.isStaff) redirect("/admin");
  if (person?.firmId && firmOf(person.firmId).status !== "approved") redirect("/waiting");
  redirect(await wasLoggedIn() ? "/login?ended=1" : "/login");
}

export async function getCases(): Promise<CaseRow[]> {
  const { firm } = await getLawyer();
  const { empty } = await ready();
  if (empty) return [];
  return newestFirst(store.cases.filter((c) => c.firmId === firm.id)).map(toRow);
}

/** Newest activity first. A new case counts as activity. */
function newestFirst(cases: SampleCase[]) {
  const latest = new Map(cases.map((c) => [c.id, latestUpdate(c.id)?.createdAt ?? c.createdAt]));
  return cases.sort((a, b) => latest.get(b.id)!.localeCompare(latest.get(a.id)!));
}

/** The firm's own clients, A to Z. */
export async function getClients(): Promise<ClientRow[]> {
  const { firm } = await getLawyer();
  const { empty } = await ready();
  if (empty) return [];
  return store.clients
    .filter((c) => c.firmId === firm.id)
    .map(({ id, name, phone }) => {
      const cases = store.cases.filter((c) => c.clientId === id).map(toRow);
      return {
        id, name, phone,
        openCases: cases.filter((c) => c.status !== "concluded").length,
        needUpdate: cases.filter((c) => c.needsUpdate).length,
        caseTitles: cases.map((c) => c.title),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** One client with all their cases. Every view is logged. */
export async function getClientPage(clientId: string): Promise<ClientPageInfo | null> {
  const { user, firm } = await getLawyer();
  await ready();
  const found = store.clients.find((c) => c.id === clientId && c.firmId === firm.id);
  if (!found) return null;
  store.activity.push({ at: new Date().toISOString(), firmId: firm.id, actor: "lawyer", actorId: user.id, action: "view_client", aboutId: clientId });
  const cases = newestFirst(store.cases.filter((c) => c.clientId === clientId)).map(toRow);
  const { id, name, phone, consentedAt } = found;
  return { id, name, phone, consentedAt, cases: cases.sort((a, b) => Number(a.status === "concluded") - Number(b.status === "concluded")) };
}

export async function getLawyerCase(caseId: string): Promise<LawyerCase | null> {
  const { user, firm, member } = await getLawyer();
  await ready();
  const found = store.cases.find((c) => c.id === caseId && c.firmId === firm.id);
  if (!found) return null;
  store.activity.push({ at: new Date().toISOString(), firmId: firm.id, actor: "lawyer", actorId: user.id, action: "view_case", caseId });
  return {
    ...toRow(found),
    clientId: found.clientId,
    clientPhone: clientOf(found).phone,
    clientLink: clientCasePath(found.id, firm.slug),
    updates: updatesOf(caseId, true).map((u) => {
      const { postedBy, removedAt, removedBy, courtDate } = store.updates.find((x) => x.id === u.id)!;
      return {
        ...u,
        postedBy: userOf(postedBy).name,
        messageStatus: store.messages.find((m) => m.updateId === u.id)?.status ?? null,
        voiceDeleted: store.voices.some((v) => v.updateId === u.id && !v.bytes),
        canDeleteVoice: u.voice !== null && !removedAt && (postedBy === user.id || member.role === "admin"),
        canEdit: !removedAt && (postedBy === user.id || member.role === "admin"),
        removed: removedAt ? { at: removedAt, by: userOf(removedBy!).name } : null,
        setCourtDate: courtDate !== undefined && courtDate === found.nextCourtDate,
      };
    }),
    documents: documentsOf(caseId),
  };
}

export async function getCaseToEdit(caseId: string) {
  const { user, firm } = await getLawyer();
  await ready();
  const found = store.cases.find((c) => c.id === caseId && c.firmId === firm.id);
  if (!found) return null;
  store.activity.push({ at: new Date().toISOString(), firmId: firm.id, actor: "lawyer", actorId: user.id, action: "view_case", caseId });
  return { id: found.id, title: found.title, clientId: found.clientId, clientName: clientOf(found).name };
}

/** One phone number can be a client of more than one firm. */
const clientsOf = (phone: string) => store.clients.filter((c) => c.phone === phone);

/** The firm in a web address. Null when there is none, so a made up one shows nothing. */
export async function getFirmPage(slug: unknown) {
  await connection();
  const firm = firmBySlug(slug);
  return firm && publicFirm(firm.id);
}

export async function isClientOf(firmId: string) {
  const session = await clientSession();
  return session !== null && clientsOf(session.phone).some((c) => c.firmId === firmId);
}

/** For someone who did not come from a firm's page. Names only, no cases. */
export async function getClientFirms() {
  const session = await clientSession();
  if (!session) redirect("/client");
  const mine = clientsOf(session.phone);
  return { name: mine[0].name, firms: mine.map((c) => publicFirm(c.firmId)) };
}

/** This client's cases with one firm. Nothing here may show that they are with another firm too. */
export async function getClientHome(slug: string) {
  const firm = firmBySlug(slug);
  if (!firm) notFound();
  const session = await clientSession();
  const client = session && clientsOf(session.phone).find((c) => c.firmId === firm.id);
  if (!client) redirect(`/f/${firm.slug}`);
  const { empty } = await ready();
  const open = (c: ClientCaseRow) => Number(c.status !== "concluded");
  const cases = store.cases
    .filter((c) => c.clientId === client.id && !empty)
    .map((c): ClientCaseRow => {
      const { id, title, status, lastUpdate, nextCourtDate } = toRow(c);
      return { id, title, status, lastUpdate, nextCourtDate };
    })
    // Concluded ones last, then the newest update first.
    .sort((a, b) => open(b) - open(a) || (b.lastUpdate?.createdAt ?? "").localeCompare(a.lastUpdate?.createdAt ?? ""));
  return { name: client.name, firm: publicFirm(firm.id), cases };
}

/** The case, only if this phone is signed in and the case belongs to its owner. */
export async function getClientCase(caseId: string): Promise<ClientCase | null> {
  const session = await clientSession();
  if (!session) return null;
  const { empty } = await ready();
  const found = store.cases.find((c) => c.id === caseId && clientOf(c).phone === session.phone);
  if (!found) return null;
  store.activity.push({ at: new Date().toISOString(), firmId: found.firmId, actor: "client", actorId: found.clientId, action: "view_case", caseId });
  const firm = publicFirm(found.firmId);
  const firmCases = store.cases.filter((c) => c.clientId === found.clientId).length;
  return {
    back: firmCases > 1 ? { href: `/f/${firm.slug}/cases`, label: "All your cases" } : null,
    id: found.id,
    title: found.title,
    clientName: clientOf(found).name,
    status: found.status,
    firm,
    updates: empty ? [] : updatesOf(caseId),
    nextCourtDate: empty ? null : upcoming(found),
    documents: empty ? [] : documentsOf(caseId),
  };
}

/** Who is asking, only if they are the firm's lawyer or the client on that case. A client loses a removed update. */
async function whoCanOpen(caseId: string, updateId: string | null) {
  const [lawyer, client] = await Promise.all([lawyerSession(), clientSession()]);
  const owner = store.cases.find((c) => c.id === caseId);
  if (!owner) return null;
  const asLawyer = lawyer?.firm.id === owner.firmId ? lawyer.user.id : null;
  const asClient = !isRemoved(updateId) && client?.phone === clientOf(owner).phone ? owner.clientId : null;
  const actorId = asLawyer ?? asClient;
  if (!actorId) return null;
  return { firmId: owner.firmId, actor: asLawyer ? ("lawyer" as const) : ("client" as const), actorId, caseId };
}

/** A voice note, with the same rules as a file. `log` is false for the later parts of one play. */
export async function openVoice(id: string, log: boolean) {
  const voice = store.voices.find((v) => v.id === id);
  const who = await whoCanOpen(voice?.caseId ?? "", voice?.updateId ?? null);
  if (!voice?.bytes || !who) return null;
  if (log) store.activity.push({ at: new Date().toISOString(), ...who, action: "play_voice", voiceId: id });
  return { type: voice.type, bytes: voice.bytes };
}

/** Every view is logged. */
export async function openDocument(id: string) {
  const doc = store.documents.find((d) => d.id === id);
  const who = await whoCanOpen(doc?.caseId ?? "", doc?.updateId ?? null);
  if (!doc || !who) return null;
  store.activity.push({ at: new Date().toISOString(), ...who, action: "view_document", documentId: id });
  return { name: doc.name, bytes: doc.bytes ?? samplePdf(doc.name) };
}

export const myFirms = (userId: string) =>
  store.members
    .filter((m) => m.userId === userId && memberState(m) === "active" && firmOf(m.firmId).status === "approved")
    .map((m) => ({ ...publicFirm(m.firmId), role: m.role }));

export async function getMyFirms() {
  const session = await userSession();
  if (!session) redirect("/login");
  return myFirms(session.user.id);
}

/** Admins only. Anyone else in the firm goes back to their cases. */
export async function getTeam() {
  const { user, firm, member } = await getLawyer();
  if (member.role !== "admin" || firm.kind !== "firm") redirect("/cases");
  await ready();
  const members: TeamMember[] = store.members
    .filter((m) => m.firmId === firm.id)
    .map((m) => {
      const { name, email } = userOf(m.userId);
      return {
        userId: m.userId, name, email, role: m.role, state: memberState(m),
        lastLoginAt: m.lastLoginAt, removedAt: m.removedAt, isYou: m.userId === user.id,
      };
    });
  const invites: TeamInvite[] = store.invites
    .filter((i) => i.firmId === firm.id && openInvite(i.token))
    .map((i) => ({ id: i.id, email: i.email, role: i.role, expiresAt: new Date(i.expiresAt).toISOString(), link: `/invite/${i.token}` }));
  return {
    firmName: firm.name, members, invites, checkDue: teamCheckDue(firm.teamCheckedAt),
    pauseDays: PAUSE_DAYS, inviteDays: INVITE_DAYS,
  };
}

/** A reminder on the case list, for admins with others on the team. */
export async function isTeamCheckDue() {
  const { firm, member } = await getLawyer();
  const others = store.members.some((m) => m.firmId === firm.id && m.userId !== member.userId && !m.removedAt);
  return member.role === "admin" && others && teamCheckDue(firm.teamCheckedAt);
}

/** Null for a used, cancelled, expired or made up link. They all look the same. */
export async function getInvite(token: string) {
  await connection();
  const invite = openInvite(token);
  if (!invite) return null;
  return {
    email: invite.email, role: invite.role, firmName: firmOf(invite.firmId).name,
    hasAccount: store.users.some((u) => u.email === invite.email),
  };
}

export async function getWaiting() {
  const session = await userSession();
  if (!session?.firmId) redirect("/login");
  const { name, status, declineReason } = firmOf(session.firmId);
  if (status === "approved") redirect("/cases");
  return { personName: session.user.name, firmName: name, status, declineReason };
}

/** For our own staff. Holds what the firm told us, and never any case. */
/** What TLS staff see about a firm's plan. */
function planLine(firm: SampleFirm) {
  if (firm.status !== "approved") return null;
  const { state, plan, endsOn } = planStanding(store.payments.filter((p) => p.firmId === firm.id), lagosToday());
  if (!plan || !endsOn) return "No plan yet";
  return `${planOf(plan.planId)!.name} plan, ${state === "active" ? "paid until" : "ended on"} ${formatDate(endsOn)}`;
}

export async function getApplications(): Promise<FirmApplication[]> {
  if (!(await staffSession())) redirect("/login");
  const { empty } = await ready();
  if (empty) return [];
  const plain = (n: string | null) => (n ?? "").replace(/[^a-z0-9]/gi, "").toLowerCase();
  return store.firms
    .map((f) => {
      const contact = userOf(f.contactId);
      return {
        id: f.id, name: f.name, kind: f.kind, status: f.status,
        contactName: contact.name, contactEmail: contact.email, contactPhone: f.contactPhone,
        cacNumber: f.cacNumber, enrolmentNumber: f.enrolmentNumber,
        createdAt: f.createdAt, decidedAt: f.decidedAt, plan: planLine(f),
        decidedBy: f.decidedBy ? userOf(f.decidedBy).name : null, declineReason: f.declineReason,
        sameNumberAs: store.firms
          .filter((o) => o.id !== f.id && (
            (f.cacNumber && plain(o.cacNumber) === plain(f.cacNumber)) || plain(o.enrolmentNumber) === plain(f.enrolmentNumber)
          ))
          .map((o) => o.name),
      };
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** One update uses one credit, or more with a voice note. Days follow Lagos time. */
export function creditsOf(firm: SampleFirm, empty = false) {
  const mine = new Set(store.cases.filter((c) => c.firmId === firm.id).map((c) => c.id));
  const dayOf = (iso: string) => lagosToday(Date.parse(iso));
  const uses = empty ? [] : store.updates.filter((u) => mine.has(u.caseId)).map((u) => ({ day: dayOf(u.createdAt), credits: u.credits }));
  const payments = empty ? [] : store.payments.filter((p) => p.firmId === firm.id);
  const today = lagosToday();
  const standing = planStanding(payments, today);
  const used = (from: string, to: string) => uses.reduce((sum, u) => (u.day >= from && u.day < to ? sum + u.credits : sum), 0);
  const month = today.slice(0, 7);
  const started = dayOf(firm.createdAt).slice(0, 7);
  return {
    ...standing,
    ...creditsLeft(lotsFrom(payments, dayOf), uses, today),
    auto: autoStanding(product.autoRenew ? firm.autoRenew : null, payments, today),
    /** Since this month of the plan began. */
    used: standing.monthStart ? used(standing.monthStart, addDays(today, 1)) : 0,
    past: [1, 2, 3, 4, 5, 6]
      .map((n) => addMonths(month, -n))
      .filter((m) => m >= started)
      .map((m) => ({ month: m, used: used(`${m}-01`, `${addMonths(m, 1)}-01`) })),
  };
}

const paymentView = (p: Payment) => ({
  id: p.id, kind: p.kind, status: p.status, amount: p.amount, credits: p.credits, months: p.months,
  startsOn: p.startsOn, endsOn: p.endsOn, autoRenew: p.autoRenew, byItself: p.autoFor !== null, at: p.paidAt ?? p.createdAt,
  number: p.id.replaceAll("-", "").slice(-10).toUpperCase(),
  title: p.kind === "credits" ? `${count(p.credits)} extra credits` : `${planOf(p.planId)!.name} plan, ${p.months === 12 ? "1 year" : "1 month"}`,
});

/** Only admins see money. */
export async function getBilling() {
  const { firm, member } = await getLawyer();
  const { empty } = await ready();
  const admin = member.role === "admin";
  const payments = !admin || empty ? [] : store.payments.filter((p) => p.firmId === firm.id && p.status !== "waiting").map(paymentView);
  return { admin, credits: creditsOf(firm, empty), payments: payments.sort((a, b) => b.at.localeCompare(a.at)) };
}

/** For the pages where an admin picks what to pay for. */
export async function getPayChoice() {
  const { firm, member } = await getLawyer();
  if (member.role !== "admin") redirect("/credits");
  const { empty } = await ready();
  return creditsOf(firm, empty);
}

/** One payment. Another firm's looks the same as one that does not exist. */
export async function getPayment(id: string) {
  const { firm, member } = await getLawyer();
  if (member.role !== "admin") redirect("/credits");
  await ready();
  const payment = store.payments.find((p) => p.id === id && p.firmId === firm.id);
  if (!payment) notFound();
  return { ...paymentView(payment), firmName: firm.name, paidBy: userOf(payment.startedBy).name };
}

export async function getProfile() {
  const { user, firm, member } = await getLawyer();
  await ready();
  const now = Date.now();
  return {
    name: user.name, email: user.email, role: member.role, firmName: firm.name, lastLoginAt: member.lastLoginAt,
    devices: [...store.lawyerSessions.values()].filter((s) => s.userId === user.id && s.expiresAt > now).length,
  };
}

/** Admins only. */
export async function getSettings() {
  const { firm, member } = await getLawyer();
  if (member.role !== "admin") redirect("/profile");
  await ready();
  const { kind, cacNumber, enrolmentNumber } = firm;
  // Until the domain is bought, the address this page was opened on.
  const head = await headers();
  const address = product.address || `${head.get("x-forwarded-proto") ?? "http"}://${head.get("host")}`;
  return {
    firm: publicFirm(firm.id), kind, cacNumber, enrolmentNumber,
    button: { code: loginButtonCode(address, firm.slug, firm.colour), link: `${address}/f/${firm.slug}`, testing: !product.address },
  };
}
