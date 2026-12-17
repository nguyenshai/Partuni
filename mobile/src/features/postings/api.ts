import { request } from "@/shared/api/client";
import type { Job, JobInput, RecruiterJobSummary } from "@/features/postings/types";
import type { JobState } from "@/shared/types/api";

const base = "/recruiter/jobs";
const one = (id: string) => `${base}/${encodeURIComponent(id)}`;

/** GET /recruiter/jobs (UC12): own jobs in every state. */
export function listMyJobs(state?: JobState): Promise<RecruiterJobSummary[]> {
  return request<RecruiterJobSummary[]>(base, { query: { state } });
}

/** GET /recruiter/jobs/{id}. 404 unknown, 403 another recruiter's job. */
export function getMyJob(id: string): Promise<Job> {
  return request<Job>(one(id));
}

/** POST /recruiter/jobs → 201 DRAFT. 400 fields.company if no company is saved. */
export function createJob(input: JobInput): Promise<Job> {
  return request<Job>(base, { method: "POST", body: input });
}

/** PUT /recruiter/jobs/{id} with the full JobInput. Published/closed jobs are rechecked (400). */
export function updateJob(id: string, input: JobInput): Promise<Job> {
  return request<Job>(one(id), { method: "PUT", body: input });
}

/** POST /recruiter/jobs/{id}/publish. 400 with fields per problem, 409 if not DRAFT. */
export function publishJob(id: string): Promise<Job> {
  return request<Job>(`${one(id)}/publish`, { method: "POST" });
}

/** POST /recruiter/jobs/{id}/close. 409 if not PUBLISHED. */
export function closeJob(id: string): Promise<Job> {
  return request<Job>(`${one(id)}/close`, { method: "POST" });
}

/** POST /recruiter/jobs/{id}/reopen {deadline}. 400 deadline missing/past, 409 if not CLOSED. */
export function reopenJob(id: string, deadline: string): Promise<Job> {
  return request<Job>(`${one(id)}/reopen`, { method: "POST", body: { deadline } });
}

/** DELETE /recruiter/jobs/{id} → 204, DRAFT only (409 otherwise). */
export async function deleteJob(id: string): Promise<void> {
  await request<void>(one(id), { method: "DELETE" });
}
