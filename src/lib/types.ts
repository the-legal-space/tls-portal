export type CaseStatus = "active" | "on_hold" | "concluded";
export const STATUS_LABELS: Record<CaseStatus, string> = {
  active: "Ongoing",
  on_hold: "On hold",
  concluded: "Concluded",
};

export type MessageStatus = "queued" | "sent" | "delivered" | "failed" | "cancelled";

export type Firm = { id: string; name: string; /** The firm's part of its web address. */ slug: string; initials: string; colour: string; /** Its web address, once there is one. */ logo: string | null };
export type CaseDocument = { id: string; name: string; createdAt: string };
export type Role = "admin" | "lawyer";
export const ROLE_LABELS: Record<Role, string> = { admin: "Admin", lawyer: "Lawyer" };
export type FirmKind = "firm" | "solo";
export type FirmStatus = "pending" | "approved" | "declined";

export type TeamMember = {
  userId: string;
  name: string;
  email: string;
  role: Role;
  state: "active" | "paused" | "removed";
  lastLoginAt: string | null;
  removedAt: string | null;
  isYou: boolean;
};
export type TeamInvite = { id: string; email: string; role: Role; expiresAt: string; link: string };

export type FirmApplication = {
  id: string;
  name: string;
  kind: FirmKind;
  status: FirmStatus;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  cacNumber: string | null;
  enrolmentNumber: string;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  plan: string | null;
  declineReason: string | null;
  /** Another firm already gave the same CAC or enrolment number. */
  sameNumberAs: string[];
};

export type FirmNotice = {
  key: string;
  kind: "failed" | "quiet" | "court" | "team" | "credits";
  at: string;
  href: string;
  title: string;
  text: string;
  read: boolean;
};

export type VoiceNote = { id: string; seconds: number };
export type Update = { id: string; body: string; createdAt: string; editedAt: string | null; files: CaseDocument[]; voice: VoiceNote | null };
export type LawyerUpdate = Update & {
  postedBy: string;
  messageStatus: MessageStatus | null;
  voiceDeleted: boolean;
  /** The lawyer who posted it, or an admin. */
  canDeleteVoice: boolean;
  /** The same people can change the words. */
  canEdit: boolean;
  /** Taken away from the client. Kept here as the firm's record. */
  removed: { at: string; by: string } | null;
  setCourtDate: boolean;
};

export type CaseRow = {
  id: string;
  title: string;
  clientName: string;
  status: CaseStatus;
  lastUpdate: { body: string; createdAt: string } | null;
  /** Only set when the case is not concluded and the date is today or later. */
  nextCourtDate: string | null;
  /** Ongoing, with no update for 30 days or more. */
  needsUpdate: boolean;
  courtSoon: boolean;
};

export type LawyerCase = CaseRow & {
  clientId: string;
  clientPhone: string;
  /** The page the client sees. */
  clientLink: string;
  /** Newest first. */
  updates: LawyerUpdate[];
  documents: CaseDocument[];
};

/** One person in the firm's client list. */
export type ClientRow = {
  id: string;
  name: string;
  phone: string;
  openCases: number;
  /** Open cases with no update for 30 days or more. */
  needUpdate: number;
  /** So a client can be found by the name of a case. */
  caseTitles: string[];
};
export type ClientPageInfo = {
  id: string;
  name: string;
  phone: string;
  consentedAt: string;
  /** Open ones first, then the newest activity. */
  cases: CaseRow[];
};

export type ClientCaseRow = Pick<CaseRow, "id" | "title" | "status" | "lastUpdate" | "nextCourtDate">;

export type ClientCase = {
  /** Where "back" goes, when there is more than this one case. */
  back: { href: string; label: string } | null;
  id: string;
  title: string;
  clientName: string;
  status: CaseStatus;
  firm: Firm;
  /** Newest first. */
  updates: Update[];
  nextCourtDate: string | null;
  documents: CaseDocument[];
};
