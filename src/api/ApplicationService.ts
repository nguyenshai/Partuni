import { USE_MOCK } from "../config";
import type { ApplicationDetail, ApplyRequest } from "../types/application";
import { api } from "./client";
import { type ApiApplication, applicationFromApi } from "./mappers";
import { mockSubmitApplication } from "./mockApplications";

/**
 * Application endpoints (see "PartUni API Contract"):
 *   POST /jobs/{jobId}/applications  { cvVersionId, coverNote? }
 *     -> 201 { applicationId, jobId, status: "Pending", submittedAt }
 *     -> 200 with the existing application if the student already applied (a retry never creates a duplicate)
 *     -> 400 profile or CV not valid, 409 job closed, expired or hidden, 404 job or CV not found
 */

/** UC09: create the application (status Pending). */
export async function submitApplication(jobId: string, req: ApplyRequest): Promise<ApplicationDetail> {
  if (USE_MOCK) return mockSubmitApplication(jobId, req);
  const note = req.coverNote?.trim();
  const raw = await api.post<ApiApplication>(`/jobs/${encodeURIComponent(jobId)}/applications`, {
    cvVersionId: req.cvVersionId,
    coverNote: note ? note : undefined,
  });
  return applicationFromApi(raw);
}