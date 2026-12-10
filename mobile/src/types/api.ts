// Payload types mirroring docs/api.md (contract v1.2) and the backend DTOs.

export type Role = "STUDENT" | "RECRUITER" | "ADMINISTRATOR";
export type EmploymentType = "PART_TIME" | "INTERNSHIP" | "FULL_TIME";
export type WorkArrangement = "ON_SITE" | "REMOTE" | "HYBRID";
export type JobState = "DRAFT" | "PUBLISHED" | "CLOSED";
export type Visibility = "VISIBLE" | "HIDDEN";
export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";
/** Computed by the server; it never changes an application's status. UNAVAILABLE = hidden job or suspended recruiter. */
export type JobAvailability = "OPEN" | "CLOSED" | "EXPIRED" | "UNAVAILABLE";
export type Decision = "ACCEPTED" | "REJECTED";
export type AccountState = "ACTIVE" | "SUSPENDED";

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

// Student profile (v1.2, UC03)
export interface PortfolioLink {
  label: string;
  url: string;
}
/** PUT /profile body. Replaces the whole profile, portfolio links included. */
export interface StudentProfileInput {
  fullName: string;
  contactEmail: string;
  phone: string | null;
  education: string | null;
  skills: string | null;
  experience: string | null;
  availability: string | null;
  portfolioLinks: PortfolioLink[];
}
/** `complete` is true when fullName and a valid contactEmail are present (BR05). */
export type StudentProfile = StudentProfileInput & { complete: boolean };
/** The profile as it was when the application was submitted (the links sit beside it). */
export type SubmittedProfile = Omit<StudentProfileInput, "portfolioLinks">;

// Applications (v1.2, UC10, UC13-UC15)
export interface StatusHistoryEntry {
  status: ApplicationStatus;
  changedAt: string;
  message: string | null;
}
export interface ApplicationListItem {
  applicationId: string;
  jobId: string;
  jobTitle: string | null;
  companyName: string | null;
  status: ApplicationStatus;
  submittedAt: string;
  jobAvailability: JobAvailability;
}
/** GET /applications/{id}: the v1.1 fields plus the snapshots and the history (oldest first). */
export type StudentApplicationDetail = ApplicationSummary & {
  jobAvailability: JobAvailability;
  cvDisplayName: string;
  submittedProfile: SubmittedProfile;
  portfolioLinks: PortfolioLink[];
  history: StatusHistoryEntry[];
};
export interface ApplicantSummary {
  applicationId: string;
  applicantName: string;
  submittedAt: string;
  status: ApplicationStatus;
}
export interface RecruiterApplicationDetail {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  status: ApplicationStatus;
  submittedAt: string;
  coverNote: string | null;
  submittedProfile: SubmittedProfile;
  portfolioLinks: PortfolioLink[];
  cv: { displayName: string; originalFilename: string; sizeBytes: number };
  history: StatusHistoryEntry[];
}
export interface DecisionRequest {
  decision: Decision;
  /** At most 500 characters. */
  message?: string;
}

// Administrator (v1.2, UC17)
export interface UserSummary {
  accountId: string;
  email: string;
  role: Role;
  state: AccountState;
  /** The student's full name or the company name. */
  displayName: string | null;
  createdAt: string;
}
export interface StateChange {
  fromState: AccountState;
  toState: AccountState;
  reason: string;
  adminEmail: string;
  changedAt: string;
}
/** stateHistory is newest first. */
export type UserDetail = UserSummary & { stateHistory: StateChange[] };
export interface UserQuery {
  query?: string;
  role?: Role;
  state?: AccountState;
}
