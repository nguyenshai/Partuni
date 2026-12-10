// Payload types mirroring docs/api.md (contract v1.2) and the backend DTOs.

export type Role = "STUDENT" | "RECRUITER" | "ADMINISTRATOR";
export type EmploymentType = "PART_TIME" | "INTERNSHIP" | "FULL_TIME";
export type WorkArrangement = "ON_SITE" | "REMOTE" | "HYBRID";
export type JobState = "DRAFT" | "PUBLISHED" | "CLOSED";
export type Visibility = "VISIBLE" | "HIDDEN";
export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";

export const EMPLOYMENT_TYPES: EmploymentType[] = ["PART_TIME", "INTERNSHIP", "FULL_TIME"];
export const WORK_ARRANGEMENTS: WorkArrangement[] = ["ON_SITE", "REMOTE", "HYBRID"];

/** Error body: `message` is always present, `fields` only on 400. */
export interface ErrorBody {
  message: string;
  fields?: Record<string, string>;
}

// Auth
export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  token: string;
  role: Role;
  userId: string;
}

// Jobs (student)
export interface JobSearchParams {
  keyword?: string;
  city?: string;
  salaryMin?: number;
  salaryMax?: number;
  /** Comma-separated skill tags. */
  skills?: string;
}

export interface JobSummary {
  id: string;
  title: string | null;
  companyName: string | null;
  city: string | null;
  employmentType: EmploymentType | null;
  workArrangement: WorkArrangement | null;
  salary: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  deadline: string | null;
  postedAt: string | null;
  skills: string[];
}

export interface JobDetail extends JobSummary {
  companyIndustry: string | null;
  description: string | null;
  requirements: string | null;
  schedule: string | null;
  state: JobState;
  visibility: Visibility;
  acceptingApplications: boolean;
  myApplicationId: string | null;
}

/** Response of every /recruiter/jobs endpoint: the same shape as JobDetail. */
export type Job = JobDetail;

// CVs
export interface CVResponse {
  id: string;
  displayName: string;
  originalFilename: string;
  sizeBytes: number;
  uploadedAt: string;
}

// Applications
export interface ApplyRequest {
  cvVersionId: string;
  coverNote?: string;
}
/** 201 for a new application, 200 with the existing one. */
export interface ApplicationResponse {
  applicationId: string;
  jobId: string;
  status: ApplicationStatus;
  submittedAt: string;
}
export interface ApplicationSummary {
  history?: StatusEvent[];
  cvDisplayName?: string;
  jobAvailability?: string;
  submittedProfile?: Omit<StudentProfile, "portfolioLinks" | "complete">;
  portfolioLinks?: StudentProfile["portfolioLinks"];
  applicationId: string;
  jobId: string;
  jobTitle: string | null;
  companyName: string | null;
  status: ApplicationStatus;
  submittedAt: string;
  cvVersionId: string;
  coverNote: string | null;
}

// Company
export interface CompanyRequest {
  name: string;
  description: string;
  city: string;
  contactEmail: string;
  website: string | null;
  phone: string | null;
  industry: string | null;
}
export interface CompanyResponse {
  name: string | null;
  description: string | null;
  city: string | null;
  contactEmail: string | null;
  website: string | null;
  phone: string | null;
  industry: string | null;
  complete: boolean;
}

// Recruiter jobs
export interface RecruiterJobSummary {
  id: string;
  title: string | null;
  state: JobState;
  visibility: Visibility;
  deadline: string | null;
  expired: boolean;
  applicationCount: number;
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
}

export interface ReopenRequest {
  deadline: string;
}

export interface StudentProfile {
  fullName: string;
  contactEmail: string;
  phone: string | null;
  education: string | null;
  skills: string | null;
  experience: string | null;
  availability: string | null;
  portfolioLinks: {label: string; url: string}[];
  complete?: boolean;
}
export interface ApplicationRow {
  applicationId: string; status: ApplicationStatus; submittedAt: string;
}
export interface StudentRow extends ApplicationRow {
  jobId: string; jobTitle: string; companyName: string; jobAvailability: string;
}
export interface Candidate extends ApplicationRow {
  jobId?: string;
  jobTitle: string; submittedProfile: Omit<StudentProfile, "portfolioLinks" | "complete">;
  portfolioLinks: StudentProfile["portfolioLinks"]; coverNote: string | null;
  cv: {displayName: string; originalFilename?: string; sizeBytes?: number}; history: StatusEvent[];
}
export interface StatusEvent {status: ApplicationStatus; changedAt: string; message: string | null}
export interface ManagedUser {
  accountId: string; displayName: string | null; email: string; role: Role;
  state: "ACTIVE" | "SUSPENDED"; createdAt: string;
}
export interface ManagedUserDetail extends ManagedUser {
  stateHistory: {fromState: string; toState: string; adminEmail: string; reason: string; changedAt: string}[];
}
