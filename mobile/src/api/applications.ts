import { requestWithStatus, request } from "./client";
import type { ApplicationResponse, ApplicationSummary, ApplyRequest } from "@/types/api";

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

/** GET /applications/{id} (owner only, 404 otherwise). */
export function getApplication(id: string): Promise<ApplicationSummary> {
  return request<ApplicationSummary>(`/applications/${encodeURIComponent(id)}`);
}
