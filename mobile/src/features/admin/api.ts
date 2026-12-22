import type { VerificationStatus } from "@/features/company/types";
import { request } from "@/shared/api/client";
import type {
  AdminJobDetail,
  AdminJobQuery,
  AdminJobSummary,
  HideCategory,
  UserDetail,
  UserQuery,
  UserSummary,
  VerificationDecisionValue,
  VerificationDetail,
  VerificationSummary,
} from "@/features/admin/types";

const one = (id: string) => `/admin/users/${encodeURIComponent(id)}`;

/** A blank reason sends `{}`, so the server applies its default (T2). */
function reasonBody(reason?: string): { reason?: string } {
  const trimmed = reason?.trim();
  return trimmed ? { reason: trimmed } : {};
}

/** GET /admin/users (UC17): newest first, no paging. 400 unknown role or state, 403 not an administrator. */
export function listUsers(q: UserQuery): Promise<UserSummary[]> {
  return request<UserSummary[]>("/admin/users", { query: { query: q.query, role: q.role, state: q.state } });
}

/** GET /admin/users/{id} (UC17): the user and the state history (newest first). 404 unknown account. */
export function getUser(id: string): Promise<UserDetail> {
  return request<UserDetail>(one(id));
}

/**
 * POST /admin/users/{id}/suspend (UC17). Empty reason is saved as "Violated app policy".
 * 404 unknown, 400 own account or reason over 500 characters, 409 already SUSPENDED.
 */
export function suspendUser(id: string, reason?: string): Promise<UserDetail> {
  return request<UserDetail>(`${one(id)}/suspend`, { method: "POST", body: reasonBody(reason) });
}

/**
 * POST /admin/users/{id}/reactivate (UC17). Empty reason is saved as "Reactivated by an administrator".
 * 404 unknown, 400 reason over 500 characters, 409 already ACTIVE.
 */
export function reactivateUser(id: string, reason?: string): Promise<UserDetail> {
  return request<UserDetail>(`${one(id)}/reactivate`, { method: "POST", body: reasonBody(reason) });
}

const oneJob = (id: string) => `/admin/jobs/${encodeURIComponent(id)}`;

/** GET /admin/jobs (UC18): published and closed jobs, newest first. 400 unknown visibility, 403 not an administrator. */
export function listAdminJobs(q: AdminJobQuery): Promise<AdminJobSummary[]> {
  return request<AdminJobSummary[]>("/admin/jobs", { query: { keyword: q.keyword, visibility: q.visibility } });
}

/** GET /admin/jobs/{id} (UC18): the job, its `version` and the moderation history. 404 unknown job or a draft. */
export function getAdminJob(id: string): Promise<AdminJobDetail> {
  return request<AdminJobDetail>(oneJob(id));
}

/** POST /admin/jobs/{id}/hide. 400 missing category or version, 409 stale version or already hidden. */
export function hideJob(id: string, category: HideCategory, note: string, version: number): Promise<AdminJobDetail> {
  const trimmed = note.trim();
  return request<AdminJobDetail>(`${oneJob(id)}/hide`, {
    method: "POST",
    body: trimmed ? { category, note: trimmed, version } : { category, version },
  });
}

/** POST /admin/jobs/{id}/restore. 400 blank reason, 409 stale version or already visible. */
export function restoreJob(id: string, reason: string, version: number): Promise<AdminJobDetail> {
  return request<AdminJobDetail>(`${oneJob(id)}/restore`, { method: "POST", body: { reason: reason.trim(), version } });
}

const oneVerification = (id: string) => `/admin/verifications/${encodeURIComponent(id)}`;

/** GET /admin/verifications (UC19): newest first, optionally one status. 400 unknown status. */
export function listVerifications(status?: VerificationStatus): Promise<VerificationSummary[]> {
  return request<VerificationSummary[]>("/admin/verifications", { query: { status } });
}

/** GET /admin/verifications/{id}: the request, the company profile, the `version` and the company's history. 404 unknown. */
export function getVerification(id: string): Promise<VerificationDetail> {
  return request<VerificationDetail>(oneVerification(id));
}

/** POST /admin/verifications/{id}/decision. 400 blank note or missing version, 409 stale version or already decided. */
export function decideVerification(id: string, decision: VerificationDecisionValue, note: string, version: number): Promise<VerificationDetail> {
  return request<VerificationDetail>(`${oneVerification(id)}/decision`, {
    method: "POST",
    body: { decision, note: note.trim(), version },
  });
}
