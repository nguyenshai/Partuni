import { requestWithStatus, request } from "@/shared/api/client";
import type { ApplicationListItem, ApplicationResponse, ApplyRequest, StudentApplicationDetail } from "@/features/applications/types";
import type { ApplicationStatus } from "@/shared/types/api";

/**
 * POST /jobs/{jobId}/applications (UC09).
 * 201 = new application, 200 = the existing one (retry or already applied). Both are success.
 * 404 job/CV not found, 409 job not open, 400 invalid CV, cover note or profile.
 */
export async function apply(
  jobId: string,
  body: ApplyRequest,
): Promise<{ application: ApplicationResponse; created: boolean }> {
  const { status, data } = await requestWithStatus<ApplicationResponse>(
    `/jobs/${encodeURIComponent(jobId)}/applications`,
    { method: "POST", body },
  );
  return { application: data, created: status === 201 };
}

/**
 * GET /applications (UC10): the caller's applications, newest first. An empty list is valid (A1).
 * 400 unknown status.
 */
export function listApplications(status?: ApplicationStatus): Promise<ApplicationListItem[]> {
  return request<ApplicationListItem[]>("/applications", { query: { status } });
}

/**
 * GET /applications/{id} (UC10): owner only, 404 otherwise.
 * Returns the v1.1 fields plus the submitted snapshots and the status history.
 */
export function getApplication(id: string): Promise<StudentApplicationDetail> {
  return request<StudentApplicationDetail>(`/applications/${encodeURIComponent(id)}`);
}

/** Path of the PDF the student submitted: GET /applications/{id}/cv (404 if not the caller's). */
export function submittedCvPath(applicationId: string): string {
  return `/applications/${encodeURIComponent(applicationId)}/cv`;
}
