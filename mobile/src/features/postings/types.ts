import type { EmploymentType, WorkArrangement, JobDetail, JobState, PayPeriod, Visibility } from "@/shared/types/api";

export const EMPLOYMENT_TYPES: EmploymentType[] = ["PART_TIME", "INTERNSHIP", "FULL_TIME"];

export const WORK_ARRANGEMENTS: WorkArrangement[] = ["ON_SITE", "REMOTE", "HYBRID"];

/** Response of every /recruiter/jobs endpoint: the same shape as JobDetail. */
export type Job = JobDetail;

// Recruiter jobs
export interface RecruiterJobSummary {
  id: string;
  title: string | null;
  state: JobState;
  visibility: Visibility;
  deadline: string | null;
  expired: boolean;
  applicationCount: number;
  /** Why an administrator hid the job; null while it is visible (older servers omit it). */
  moderationReason?: string | null;
}

/** POST/PUT /recruiter/jobs body. A draft may leave fields null. PUT replaces all fields. */
export interface JobInput {
  title: string | null;
  description: string | null;
  requirements: string | null;
  skills: string[];
  city: string | null;
  employmentType: EmploymentType | null;
  workArrangement: WorkArrangement | null;
  schedule: string | null;
  deadline: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  payPeriod: PayPeriod;
  /** Omitted by older app versions; the server then keeps the saved slots. */
  slots: string[];
}

