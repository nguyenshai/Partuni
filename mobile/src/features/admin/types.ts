import type { Role } from "@/shared/types/api";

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

