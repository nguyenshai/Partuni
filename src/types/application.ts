/** Application data shared by the API layer, mock data and screens (UC09). */

export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED";

/** What the student sends when applying. */
export interface ApplyRequest {
  /** Id of one saved PDF CV (see CvSummary.id). */
  cvVersionId: string;
  coverNote?: string;
}

/** What the backend returns after an application is created (or found again). */
export interface ApplicationDetail {
  applicationId: string;
  jobId: string;
  status: ApplicationStatus;
  /** ISO 8601 timestamp in UTC. */
  submittedAt: string;
}