import { PAGE_SIZE } from "@/shared/lib/pages";
import { request } from "@/shared/api/client";
import type { JobDetail, JobSummary } from "@/shared/types/api";
import type { JobSearchParams } from "@/features/jobs/types";

/** GET /jobs (UC06, UC07): open jobs, newest first. 400 if salaryMin > salaryMax. */
export function searchJobs(params: JobSearchParams, page?: number): Promise<JobSummary[]> {
  return request<JobSummary[]>("/jobs", {
    query: {
      keyword: params.keyword,
      city: params.city,
      salaryMin: params.salaryMin,
      salaryMax: params.salaryMax,
      payPeriod: params.payPeriod,
      slots: params.slots,
      skills: params.skills,
      page,
      size: page === undefined ? undefined : PAGE_SIZE,
    },
  });
}

/** GET /jobs/{id} (UC08). 404 for an unknown id or a draft. */
export function getJob(id: string): Promise<JobDetail> {
  return request<JobDetail>(`/jobs/${encodeURIComponent(id)}`);
}
