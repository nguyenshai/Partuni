import type { PayPeriod } from "@/shared/types/api";

// Jobs (student)
export interface JobSearchParams {
  keyword?: string;
  city?: string;
  salaryMin?: number;
  salaryMax?: number;
  /** Only sent with a salary bound; the server treats a missing value as MONTH. */
  payPeriod?: PayPeriod;
  /** Comma-separated skill tags. */
  skills?: string;
}

