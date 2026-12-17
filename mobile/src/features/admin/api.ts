import { request } from "@/shared/api/client";
import type { UserDetail, UserQuery, UserSummary } from "@/features/admin/types";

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
