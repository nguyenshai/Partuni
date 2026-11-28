import { USE_MOCK } from "../config";
import { buildQuery } from "../lib/query";
import type { Job, JobSearchParams, JobSummary } from "../types/job";
import { api } from "./client";
import { type ApiJob, type ApiJobSummary, jobFromApi, jobSummaryFromApi } from "./mappers";
import { mockGetJob, mockSearchJobs } from "./mockJobs";

/**
 * Job endpoints for students (see "PartUni API Contract"):
 *   GET /jobs?keyword=&city=&salaryMin=&salaryMax=&skills=  -> 200 JobSummary[]  (only open jobs, newest first)
 *   GET /jobs/{id}                                          -> 200 Job           (404 if it does not exist)
 */

/** UC06 + UC07: search open jobs by keyword and filters. */
export async function searchJobs(params: JobSearchParams): Promise<JobSummary[]> {
  if (USE_MOCK) return mockSearchJobs(params);
  const query = buildQuery({ keyword: params.keyword, city: params.city });
  const raw = await api.get<ApiJobSummary[]>(`/jobs${query}`);
  return raw.map(jobSummaryFromApi);
}

/** UC08: full details of one job. */
export async function getJob(id: string): Promise<Job> {
  if (USE_MOCK) return mockGetJob(id);
  const raw = await api.get<ApiJob>(`/jobs/${encodeURIComponent(id)}`);
  return jobFromApi(raw);
}