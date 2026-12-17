import type { ApplicationStatus, JobAvailability, SubmittedProfile, PortfolioLink, StatusHistoryEntry } from "@/shared/types/api";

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

