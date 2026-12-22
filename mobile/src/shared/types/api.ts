// Payload types used by more than one feature, mirroring docs/api.md (contract v1.2).

export type Role = "STUDENT" | "RECRUITER" | "ADMINISTRATOR";

export type EmploymentType = "PART_TIME" | "INTERNSHIP" | "FULL_TIME";

export type WorkArrangement = "ON_SITE" | "REMOTE" | "HYBRID";

export type JobState = "DRAFT" | "PUBLISHED" | "CLOSED";

export type Visibility = "VISIBLE" | "HIDDEN";

export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";

/** Computed by the server; it never changes an application's status. UNAVAILABLE = hidden job or suspended recruiter. */
export type JobAvailability = "OPEN" | "CLOSED" | "EXPIRED" | "UNAVAILABLE";

/** Error body: `message` is always present, `fields` only on 400. */
export interface ErrorBody {
  message: string;
  fields?: Record<string, string>;
}

/** What a job's salary amounts are per. Jobs saved before the field existed are MONTH. */
export type PayPeriod = "HOUR" | "MONTH";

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
  payPeriod: PayPeriod;
  deadline: string | null;
  postedAt: string | null;
  skills: string[];
  /** UC19: the company has a Verified badge (older servers omit it). */
  companyVerified?: boolean;
}

export interface JobDetail extends JobSummary {
  companyIndustry: string | null;
  description: string | null;
  requirements: string | null;
  schedule: string | null;
  /** Working slots (`SAT_MORNING`, ...), Monday first. Empty when the job did not say. */
  slots: string[];
  state: JobState;
  visibility: Visibility;
  acceptingApplications: boolean;
  myApplicationId: string | null;
}

// CVs
export interface CVResponse {
  id: string;
  displayName: string;
  originalFilename: string;
  sizeBytes: number;
  uploadedAt: string;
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

