import "server-only";
import { randomBytes, scrypt, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { slugFor } from "./slug";
import type { CodeRecord } from "./code-limits";
import type { LoginTries } from "./login-limits";
import { planOf, UPDATE_CREDITS, type PlanId } from "@/config/plans";
import { messageText } from "./message";
import type { AutoRenew, Payment } from "./credits";
import { addDays, addMonthsToDay, lagosToday } from "./dates";
import type { CaseStatus, Firm, FirmKind, FirmStatus, MessageStatus, Role } from "./types";

// Made up cases, kept in memory. This is replaced by Supabase.
// Never put real client data here.

export const SAMPLE_CODE = "123456";
export const SAMPLE_PASSWORD = "sample1234";
// Also femi@abc.test (lawyer) and staff@tls.test (TLS staff), with the same password.
export const SAMPLE_EMAIL = "adaeze@abc.test";
// 0800 000 0001 has one case, 0002 has two, 0004 is with two law firms.
export const SAMPLE_PHONE = "0800 000 0002";

export type SampleUser = { id: string; name: string; email: string; password: string; isStaff: boolean };
export type SampleFirm = Omit<Firm, "logo"> & {
  logo: { id: string; type: string; bytes: Uint8Array<ArrayBuffer> } | null;
  kind: FirmKind;
  status: FirmStatus;
  createdAt: string;
  contactId: string;
  contactPhone: string;
  cacNumber: string | null;
  enrolmentNumber: string;
  checksDone: string[];
  decidedAt: string | null;
  decidedBy: string | null;
  declineReason: string | null;
  teamCheckedAt: string;
  autoRenew: AutoRenew | null;
  /** When they agreed to the Terms, and the day those Terms started. */
  terms: { at: string; from: string } | null;
};
export type SampleMember = {
  firmId: string;
  userId: string;
  role: Role;
  lastLoginAt: string | null;
  /** When they joined, or when an admin last let them back in. */
  allowedAt: string;
  removedAt: string | null;
};
export type SampleInvite = {
  id: string;
  /** Kept as is only in test mode, to show the link. The database keeps a hash. */
  token: string;
  firmId: string;
  email: string;
  role: Role;
  expiresAt: number;
  closed: boolean;
};

export type SampleCase = {
  id: string;
  firmId: string;
  clientId: string;
  title: string;
  status: CaseStatus;
  createdAt: string;
  nextCourtDate: string | null;
};
type SampleUpdate = { id: string; postedBy: string; caseId: string; body: string; createdAt: string; credits: number; editedAt?: string;
  /** Only when this update set a court date, with the date the case had before. */
  courtDate?: string; courtBefore?: string | null;
  /** Hidden from the client, kept for the firm. */
  removedAt?: string; removedBy?: string;
};
/** The words before each change. Lawyers' own record, never shown to clients. */
type UpdateEdit = { updateId: string; body: string; editedBy: string; at: string };
export type SampleVoice = {
  id: string;
  updateId: string;
  caseId: string;
  seconds: number;
  type: string;
  /** Null once a lawyer deletes it. The row stays, so we know there was one. */
  bytes: Uint8Array<ArrayBuffer> | null;
};
export type SampleDocument = {
  id: string;
  caseId: string;
  updateId: string | null;
  name: string;
  createdAt: string;
  /** Empty for the built in samples, which get a page made for them. */
  bytes: Uint8Array<ArrayBuffer> | null;
};
type SampleMessage = { id: string; updateId: string; clientId: string; text: string; status: MessageStatus;
  /** Termii's number for it, to match the delivery report. */
  providerId?: string; error?: string };
type Activity = {
  at: string;
  firmId: string;
  actor: "lawyer" | "client" | "staff";
  /** The person, or the client. */
  actorId: string;
  action:
    | "view_case" | "view_document" | "add_case" | "post_update" | "change_status"
    | "log_in" | "invite" | "cancel_invite" | "join" | "remove_member" | "restore_member" | "check_team"
    | "play_voice" | "delete_voice" | "sign_up" | "change_name" | "change_password" | "end_sessions" | "change_look" | "reset_password"
    | "edit_case" | "edit_client" | "add_client" | "view_client" | "change_client_phone" | "edit_update" | "remove_update" | "approve_firm" | "decline_firm"
    | "pay_plan" | "buy_credits" | "auto_renew" | "auto_renew_off";
  caseId?: string;
  documentId?: string;
  voiceId?: string;
  /** The person the action was about. */
  aboutId?: string;
};

type Store = {
  users: SampleUser[];
  firms: SampleFirm[];
  members: SampleMember[];
  invites: SampleInvite[];
  clients: { id: string; firmId: string; name: string; phone: string; consentedAt: string }[];
  cases: SampleCase[];
  /** Newest first. */
  updates: SampleUpdate[];
  updateEdits: UpdateEdit[];
  documents: SampleDocument[];
  voices: SampleVoice[];
  messages: SampleMessage[];
  activity: Activity[];
  payments: Payment[];
  postedKeys: Set<string>;
  /** For each person in each firm, the notifications they have read. */
  noticesRead: Map<string, Set<string>>;
  /** Limits for each phone number, each made up link, and each email that forgot its password. */
  codes: Map<string, CodeRecord>;
  /** For each email, known or not. */
  loginTries: Map<string, LoginTries>;
  /** Forgot password links. Only a hash of each link is kept. */
  resets: Map<string, { userId: string; expiresAt: number }>;
  /** The firm is the one whose page they came from, if any. */
  phoneLogins: Map<string, { phone: string; firmId: string | null; expiresAt: number }>;
  clientSessions: Map<string, { phone: string; expiresAt: number }>;
  lawyerSessions: Map<string, { userId: string; firmId: string | null; expiresAt: number }>;
};

function build(): Store {
  const now = Date.now();
  const ago = (days: number, hours = 0) =>
    new Date(now - days * 86_400_000 - hours * 3_600_000).toISOString();

  const s: Store = {
    users: [], firms: [], members: [], invites: [],
    clients: [], cases: [], updates: [], updateEdits: [], documents: [], voices: [], messages: [], activity: [], payments: [],
    postedKeys: new Set(), noticesRead: new Map(), codes: new Map(), loginTries: new Map(), resets: new Map(), phoneLogins: new Map(), clientSessions: new Map(), lawyerSessions: new Map(),
  };

  const password = hashAtStart(SAMPLE_PASSWORD);
  const person = (id: string, name: string, email: string, isStaff = false) =>
    s.users.push({ id, name, email, password, isStaff });
  const firm = (f: Pick<SampleFirm, "id" | "name" | "contactId" | "status"> & Partial<SampleFirm>, days: number) =>
    s.firms.push({
      slug: slugFor(f.name, (x) => s.firms.some((o) => o.slug === x)), initials: initialsOf(f.name), colour: "#1A56DB", logo: null, kind: "firm", createdAt: ago(days),
      contactPhone: "+2348000000100", cacNumber: "BN 0000001", enrolmentNumber: "SCN 000001",
      checksDone: [], decidedAt: null, decidedBy: null, declineReason: null, teamCheckedAt: ago(31), autoRenew: null, terms: null, ...f,
    });
  const member = (firmId: string, userId: string, role: Role, lastLogin: number | null) =>
    s.members.push({
      firmId, userId, role, allowedAt: ago(200), removedAt: null,
      lastLoginAt: lastLogin === null ? null : ago(lastLogin),
    });

  person("staff", "TLS Staff", "staff@tls.test", true);
  person("adaeze", "Adaeze Bello", "adaeze@abc.test");
  person("femi", "Femi Cole", "femi@abc.test");
  person("ruth", "Ruth Ekanem", "ruth@abc.test");
  person("ife", "Ife Obi", "ife@delta.test");
  person("sani", "Sani Lawal", "sani@harmattan.test");
  person("kemi", "Kemi Balogun", "kemi@solo.test");
  person("tola", "Tola Ade", "tola@harbour.test");
  const approved = { status: "approved" as const, decidedAt: ago(200), decidedBy: "staff" };
  firm({ id: "abc", name: "ABC Chambers", contactId: "adaeze", ...approved }, 201);
  firm({ id: "delta", name: "Delta Legal", contactId: "ife", cacNumber: "BN 0000002", enrolmentNumber: "SCN 000002", ...approved }, 201);
  firm({ id: "harmattan", name: "Harmattan Attorneys", contactId: "sani", status: "pending", cacNumber: "BN 0000002", enrolmentNumber: "SCN 000003" }, 1);
  firm({ id: "kemi", name: "Kemi Balogun", contactId: "kemi", status: "pending", kind: "solo", cacNumber: null, enrolmentNumber: "SCN 000004" }, 2);
  // This firm stopped paying, so it cannot post. Its clients still see their cases.
  firm({ id: "harbour", name: "Harbour Law", contactId: "tola", cacNumber: "BN 0000005", enrolmentNumber: "SCN 000005", ...approved }, 201);
  member("harbour", "tola", "admin", 1);
  member("abc", "adaeze", "admin", 1);
  member("abc", "femi", "lawyer", 3);
  member("abc", "ruth", "lawyer", 44);
  member("delta", "ife", "admin", 2);
  member("harmattan", "sani", "admin", null);
  member("kemi", "kemi", "admin", null);

  const today = lagosToday(now);
  const paid = (firmId: string, startedBy: string, planId: PlanId, startsOn: string) => {
    const { credits, price } = planOf(planId)!;
    const at = `${startsOn}T09:00:00.000Z`;
    s.payments.push({
      id: `5a3f1c2e-7b4d-4e8a-9c62-${String(s.payments.length + 1).padStart(12, "0")}`, firmId, kind: "plan", planId, months: 1, credits, amount: price,
      status: "paid", startedBy, createdAt: at, paidAt: at, startsOn, endsOn: addMonthsToDay(startsOn, 1), autoRenew: false, autoFor: null,
    });
  };
  const first = addDays(today, -40);
  paid("abc", "adaeze", "firm", first);
  paid("abc", "adaeze", "firm", addMonthsToDay(first, 1));
  // This firm is in its 7 days to renew and keep its credits.
  paid("delta", "ife", "solo", addMonthsToDay(addDays(today, -2), -1));
  paid("harbour", "tola", "solo", addDays(today, -45));

  type Seed = {
    firmId?: string;
    title: string; client: string; /** The seed number of a client added before. */ phoneOf?: number; status?: CaseStatus; court?: number;
    updates?: { body: string; at: string; file?: string; message?: MessageStatus }[];
  };
  const seeds: Seed[] = [
    {
      title: "Okafor v. Zenith Homes Ltd", client: "Chinedu Okafor", court: 6,
      updates: [
        { body: "The hearing went well. The court has asked both sides to file their final written addresses.", at: ago(1, 2), message: "failed" },
        { body: "Our witness gave evidence today.", at: ago(23), file: "Hearing notice.pdf" },
        { body: "Case adjourned.", at: ago(48) },
        { body: "Your claim has been filed in court.", at: ago(90), file: "Statement of claim.pdf" },
      ],
    },
    {
      title: "Estate of Mrs Folake Adeyemi", client: "Tunde Adeyemi", court: 19,
      updates: [{ body: "The application for probate has been filed. We are waiting for the registry.", at: ago(4), file: "Probate application.pdf" }],
    },
    { title: "Musa v. Kano Foods Ltd", client: "Ibrahim Musa", updates: [{ body: "Documents filed.", at: ago(41) }] },
    { title: "Eze v. Lekki Gardens Residents Association", client: "Ngozi Eze", court: 2, updates: [{ body: "Hearing notice received from the court.", at: ago(9) }] },
    { title: "Tenancy matter, 14 Allen Avenue", client: "Bola Akinwale" },
    { title: "Danjuma v. Sterling Motors", client: "Grace Danjuma", status: "concluded", updates: [{ body: "Judgment has been given in your favour.", at: ago(60), file: "Judgment.pdf" }] },
    { firmId: "delta", title: "Obaseki v. Coastal Bank", client: "Paul Obaseki", updates: [{ body: "Defence received.", at: ago(5), file: "Defence.pdf" }] },
    // The same client again at the same firm, and the same phone number at another firm.
    { title: "Adeyemi v. Crest Insurance Ltd", client: "Tunde Adeyemi", phoneOf: 2, status: "concluded", updates: [{ body: "The insurance company has paid in full.", at: ago(70) }] },
    { firmId: "delta", title: "Eze v. Marina Stores", client: "Ngozi Eze", phoneOf: 4 },
    { firmId: "harbour", title: "Briggs v. Apapa Freight", client: "Dora Briggs", updates: [{ body: "Your claim has been filed in court.", at: ago(30) }] },
  ];

  seeds.forEach((seed, index) => {
    const n = index + 1;
    const firmId = seed.firmId ?? "abc";
    const postedBy = firmId === "abc" ? (n % 2 ? "adaeze" : "femi") : firmId === "delta" ? "ife" : "tola";
    const caseId = `5a3f1c2e-7b4d-4e8a-9c61-${String(n).padStart(12, "0")}`;
    const phone = `+234${8_000_000_000 + (seed.phoneOf ?? n)}`;
    let client = s.clients.find((c) => c.firmId === firmId && c.phone === phone);
    if (!client) {
      client = { id: `client${n}`, firmId, name: seed.client, phone, consentedAt: ago(200) };
      s.clients.push(client);
    }
    const clientId = client.id;
    s.cases.push({
      id: caseId, firmId, clientId, title: seed.title, status: seed.status ?? "active", createdAt: ago(200),
      nextCourtDate: seed.court === undefined ? null : addDays(lagosToday(now), seed.court),
    });
    seed.updates?.forEach((u, i) => {
      const id = `update${n}${i}`;
      s.updates.push({ id, caseId, postedBy, body: u.body, createdAt: u.at, credits: UPDATE_CREDITS });
      s.messages.push({ id: `message${n}${i}`, updateId: id, clientId, text: messageText(s.firms.find((f) => f.id === firmId)!.name), status: u.message ?? "delivered" });
      if (u.file) s.documents.push({ id: `file${n}${i}`, caseId, updateId: id, name: u.file, createdAt: u.at, bytes: null });
    });
  });
  return s;
}

export function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
}

const slowHash = promisify<string, Buffer, number, Buffer>(scrypt);

/** Only while the server starts. It stops everything else while it works. */
export function hashAtStart(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
}

/** Slow on purpose, so it runs to the side. Other people's pages must not wait for it. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await slowHash(password, salt, 32)).toString("hex")}`;
}

export async function passwordMatches(password: string, stored: string) {
  const [salt, hash] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(await slowHash(password, salt, 32), hash);
}

const shared = globalThis as typeof globalThis & { sampleStore?: Store };
export const store = (shared.sampleStore ??= build());

/** A one page PDF, so the built in sample documents open. */
export function samplePdf(name: string): Uint8Array<ArrayBuffer> {
  const safe = name.replace(/[^\w .]/g, "");
  const text = `BT /F1 22 Tf 60 760 Td (${safe}) Tj /F1 12 Tf 0 -32 Td (This is a made up document for testing.) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const start = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return new TextEncoder().encode(pdf);
}
