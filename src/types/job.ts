/**
 * Job data shapes shared by the API layer, mock data and screens.
 * These mirror the planned REST responses of GET /jobs and GET /jobs/{id}
 * (SAD 4.2). If the backend uses different names, change them HERE and in
 * JobService.ts only.
 */

export type EmploymentType = "PART_TIME" | "INTERNSHIP" | "FULL_TIME";
export type WorkArrangement = "ON_SITE" | "REMOTE" | "HYBRID";

/** Lifecycle of a posting, controlled by the recruiter (UC12). */
export type JobState = "DRAFT" | "PUBLISHED" | "CLOSED";

/** Moderation flag, controlled by an administrator (UC18, P2). */
export type JobVisibility = "VISIBLE" | "HIDDEN";

/** What the job list (Explore) needs. */
export interface JobSummary {
  id: string;
  title: string;
  companyName: string;
  city: string;
  employmentType: EmploymentType;
  workArrangement: WorkArrangement;
  /** Display text, for example "₫2M/month". null means not disclosed. */
  salary: string | null;
  /** Numbers in VND per month, used by the salary filter. */
  salaryMin?: number | null;
  salaryMax?: number | null;
  /** ISO 8601 timestamp in UTC. Shown to users in UTC+07:00. */
  deadline: string;
  /** ISO 8601 timestamp in UTC. The list is sorted by this, newest first. */
  postedAt: string;
  skills: string[];
}

/** Everything the Job Details screen needs (UC08). */
export interface Job extends JobSummary {
  companyIndustry: string;
  description: string;
  requirements: string;
  schedule: string;
  state: JobState;
  visibility: JobVisibility;
}

/** Criteria of the Job Filters screen (UC07). null means "any". */
export interface JobFilters {
  city: string | null;
  employmentType: EmploymentType | null;
  workArrangement: WorkArrangement | null;
}

/** Parameters of a job search: keyword (UC06) combined with filters (UC07). */
export interface JobSearchParams extends JobFilters {
  keyword: string;
}