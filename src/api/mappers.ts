import type { ApplicationDetail, ApplicationStatus } from "../types/application";
import type { RegisterRole, Role } from "../types/auth";
import type { EmploymentType, Job, JobState, JobSummary, JobVisibility, WorkArrangement } from "../types/job";

/**
 * The backend sends the same text values that are stored in the database
 * ("Student", "Part-time", "On-site", "Published", "Pending", ...).
 * Inside the app we use upper-case names (STUDENT, PART_TIME, ...).
 * Convert ONLY here, at the API boundary, so the rest of the code never sees the server text.
 */

const ROLE_FROM_API: Record<string, Role> = { Student: "STUDENT", Recruiter: "RECRUITER", Administrator: "ADMIN" };
const ROLE_TO_API: Record<RegisterRole, string> = { STUDENT: "Student", RECRUITER: "Recruiter" };
const EMPLOYMENT_FROM_API: Record<string, EmploymentType> = {
  "Part-time": "PART_TIME",
  Internship: "INTERNSHIP",
  "Full-time": "FULL_TIME",
};
const ARRANGEMENT_FROM_API: Record<string, WorkArrangement> = { "On-site": "ON_SITE", Remote: "REMOTE", Hybrid: "HYBRID" };
const STATE_FROM_API: Record<string, JobState> = { Draft: "DRAFT", Published: "PUBLISHED", Closed: "CLOSED" };
const VISIBILITY_FROM_API: Record<string, JobVisibility> = { Visible: "VISIBLE", Hidden: "HIDDEN" };
const STATUS_FROM_API: Record<string, ApplicationStatus> = { Pending: "PENDING", Accepted: "ACCEPTED", Rejected: "REJECTED" };

function pick<T>(table: Record<string, T>, value: string, what: string): T {
  const found = table[value];
  if (found === undefined) throw new Error(`Unknown ${what} from the server: ${value}`);
  return found;
}

export const roleFromApi = (value: string): Role => pick(ROLE_FROM_API, value, "role");
export const roleToApi = (role: RegisterRole): string => ROLE_TO_API[role];
export const applicationStatusFromApi = (value: string): ApplicationStatus => pick(STATUS_FROM_API, value, "application status");

/** Shapes exactly as the backend sends them. */
export interface ApiJobSummary {
  id: string;
  title: string;
  companyName: string;
  city: string;
  employmentType: string;
  workArrangement: string;
  salary: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  deadline: string;
  postedAt: string;
  skills: string[];
}

export interface ApiJob extends ApiJobSummary {
  companyIndustry: string | null;
  description: string;
  requirements: string;
  schedule: string;
  state: string;
  visibility: string;
}

export interface ApiApplication {
  applicationId: string;
  jobId: string;
  status: string;
  submittedAt: string;
}

export function jobSummaryFromApi(raw: ApiJobSummary): JobSummary {
  return {
    id: raw.id,
    title: raw.title,
    companyName: raw.companyName,
    city: raw.city,
    employmentType: pick(EMPLOYMENT_FROM_API, raw.employmentType, "employment type"),
    workArrangement: pick(ARRANGEMENT_FROM_API, raw.workArrangement, "work arrangement"),
    salary: raw.salary ?? null,
    salaryMin: raw.salaryMin ?? null,
    salaryMax: raw.salaryMax ?? null,
    deadline: raw.deadline,
    postedAt: raw.postedAt,
    skills: raw.skills ?? [],
  };
}

export function jobFromApi(raw: ApiJob): Job {
  return {
    ...jobSummaryFromApi(raw),
    companyIndustry: raw.companyIndustry ?? "",
    description: raw.description,
    requirements: raw.requirements,
    schedule: raw.schedule,
    state: pick(STATE_FROM_API, raw.state, "job state"),
    visibility: pick(VISIBILITY_FROM_API, raw.visibility, "job visibility"),
  };
}

export function applicationFromApi(raw: ApiApplication): ApplicationDetail {
  return {
    applicationId: raw.applicationId,
    jobId: raw.jobId,
    status: applicationStatusFromApi(raw.status),
    submittedAt: raw.submittedAt,
  };
}