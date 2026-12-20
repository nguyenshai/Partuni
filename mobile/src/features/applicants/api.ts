import { PAGE_SIZE } from "@/shared/lib/pages";
import { request } from "@/shared/api/client";
import type { ApplicantSummary, DecisionRequest, RecruiterApplicationDetail } from "@/features/applicants/types";
import type { ApplicationStatus } from "@/shared/types/api";

const one = (id: string) => `/recruiter/applications/${encodeURIComponent(id)}`;

/**
 * GET /recruiter/jobs/{jobId}/applications (UC13): applicants of an own job, newest first, any job state.
 * An empty list is valid. 404 unknown job, 403 another recruiter's job, 400 unknown status.
 */
export function listApplicants(
  jobId: string,
  status?: ApplicationStatus,
  page?: number,
): Promise<ApplicantSummary[]> {
  return request<ApplicantSummary[]>(`/recruiter/jobs/${encodeURIComponent(jobId)}/applications`, {
    query: { status, page, size: page === undefined ? undefined : PAGE_SIZE },
  });
}

/** GET /recruiter/applications/{id} (UC14). 404 unknown or on another recruiter's job. Never changes the status. */
export function getApplicant(id: string): Promise<RecruiterApplicationDetail> {
  return request<RecruiterApplicationDetail>(one(id));
}

/**
 * POST /recruiter/applications/{id}/decision (UC15). Check order: 404, 400 (bad decision or message over
 * 500 characters, with `fields`), 409 (no longer PENDING: reload the detail).
 */
export function decide(id: string, body: DecisionRequest): Promise<RecruiterApplicationDetail> {
  return request<RecruiterApplicationDetail>(`${one(id)}/decision`, { method: "POST", body });
}

/** Path of the submitted PDF: GET /recruiter/applications/{id}/cv (UC14, 404 as above). */
export function applicantCvPath(id: string): string {
  return `${one(id)}/cv`;
}
