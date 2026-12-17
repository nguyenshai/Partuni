import { request } from "@/shared/api/client";
import type { JobDetail, JobSearchParams, JobSummary } from "@/types/api";

/** GET /jobs (UC06, UC07): open jobs, newest first. 400 if salaryMin > salaryMax. */
export function searchJobs(params: JobSearchParams): Promise<JobSummary[]> {
  return request<JobSummary[]>("/jobs", {
    query: {
      keyword: params.keyword,
      city: params.city,
      salaryMin: params.salaryMin,
      salaryMax: params.salaryMax,
      skills: params.skills,
    },
  });
}

/** GET /jobs/{id} (UC08). 404 for an unknown id or a draft. */
export function getJob(id: string): Promise<JobDetail> {
  return request<JobDetail>(`/jobs/${encodeURIComponent(id)}`);
}
