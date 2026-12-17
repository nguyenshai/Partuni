// Jobs (student)
export interface JobSearchParams {
  keyword?: string;
  city?: string;
  salaryMin?: number;
  salaryMax?: number;
  /** Comma-separated skill tags. */
  skills?: string;
}

