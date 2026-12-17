import type { ApplicationStatus, SubmittedProfile, PortfolioLink, StatusHistoryEntry } from "@/shared/types/api";

export type Decision = "ACCEPTED" | "REJECTED";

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

