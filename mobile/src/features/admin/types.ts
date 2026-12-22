import type { VerificationStatus } from "@/features/company/types";
import type { JobState, Role, Visibility } from "@/shared/types/api";

export type AccountState = "ACTIVE" | "SUSPENDED";

// Administrator (v1.2, UC17)
export interface UserSummary {
  accountId: string;
  email: string;
  role: Role;
  state: AccountState;
  /** The student's full name or the company name. */
  displayName: string | null;
  createdAt: string;
}

export interface StateChange {
  fromState: AccountState;
  toState: AccountState;
  reason: string;
  adminEmail: string;
  changedAt: string;
}

/** stateHistory is newest first. */
export type UserDetail = UserSummary & { stateHistory: StateChange[] };

export interface UserQuery {
  query?: string;
  role?: Role;
  state?: AccountState;
}


// Administrator (UC18): moderate job postings
export interface AdminJobSummary {
  id: string;
  title: string | null;
  companyName: string;
  city: string | null;
  state: JobState;
  visibility: Visibility;
  postedAt: string | null;
  deadline: string | null;
}

export interface ModerationEntry {
  action: "HIDE" | "RESTORE";
  reason: string;
  adminEmail: string;
  changedAt: string;
}

/** `version` must be sent back with the decision; history is newest first. */
export interface AdminJobDetail {
  id: string;
  title: string | null;
  companyName: string;
  city: string | null;
  description: string | null;
  requirements: string | null;
  schedule: string | null;
  salary: string | null;
  state: JobState;
  visibility: Visibility;
  postedAt: string | null;
  deadline: string | null;
  version: number;
  history: ModerationEntry[];
}

export type HideCategory = "MISLEADING" | "PROHIBITED" | "FRAUD";

export interface AdminJobQuery {
  keyword?: string;
  visibility?: Visibility;
}

// Administrator (UC19): verify companies
export interface VerificationSummary {
  id: string;
  companyName: string;
  businessName: string;
  status: VerificationStatus;
  submittedAt: string;
}

export interface VerificationHistoryEntry {
  id: string;
  status: VerificationStatus;
  businessName: string;
  reviewNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

/** `version` must be sent back with the decision; `history` is every request of the company, newest first. */
export interface VerificationDetail {
  id: string;
  companyName: string;
  businessName: string;
  businessReference: string;
  status: VerificationStatus;
  reviewNote: string | null;
  reviewerEmail: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  version: number;
  company: {
    name: string | null;
    description: string | null;
    city: string | null;
    contactEmail: string | null;
    website: string | null;
    phone: string | null;
    industry: string | null;
  };
  history: VerificationHistoryEntry[];
}

export type VerificationDecisionValue = "VERIFIED" | "REJECTED";
