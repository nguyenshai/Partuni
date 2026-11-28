import { canApply } from "../features/jobs/jobRules";
import type { ApplicationDetail, ApplyRequest } from "../types/application";
import { ApiError } from "./errors";
import { mockHasCv } from "./mockCvs";
import { mockGetJob } from "./mockJobs";

/** Fake applications kept in memory (mock mode only). One application per job, like the real rule. */

const delay = (ms = 500) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const APPLICATIONS = new Map<string, ApplicationDetail>();

export async function mockSubmitApplication(jobId: string, req: ApplyRequest): Promise<ApplicationDetail> {
  await delay();
  const job = await mockGetJob(jobId); // throws 404 if the job does not exist
  if (!canApply(job)) throw new ApiError("conflict", 409, "This job is closed, expired or hidden.");
  if (!mockHasCv(req.cvVersionId)) throw new ApiError("validation", 400, "Choose a PDF CV from your library.");

  // A retry (or a second tap) returns the application that already exists, never a duplicate.
  const existing = APPLICATIONS.get(jobId);
  if (existing) return existing;

  const created: ApplicationDetail = {
    applicationId: `app-${APPLICATIONS.size + 1}`,
    jobId,
    status: "PENDING",
    submittedAt: new Date().toISOString(),
  };
  APPLICATIONS.set(jobId, created);
  return created;
}