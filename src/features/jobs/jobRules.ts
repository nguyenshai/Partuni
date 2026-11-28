import type { Job } from "../../types/job";

/**
 * Business rules about whether a job can receive applications.
 * Pure functions (no React, no network) so they are easy to test and reuse
 * in the Apply flow (UC09).
 */

export type JobAvailability = "OPEN" | "CLOSED" | "EXPIRED" | "HIDDEN";

type AvailabilityInput = Pick<Job, "state" | "visibility" | "deadline">;

/**
 * Order of checks: hidden by a moderator, then closed by the recruiter,
 * then past its deadline. Only OPEN jobs accept applications.
 */
export function getAvailability(job: AvailabilityInput, now: Date = new Date()): JobAvailability {
  if (job.visibility === "HIDDEN") return "HIDDEN";
  if (job.state !== "PUBLISHED") return "CLOSED";
  if (new Date(job.deadline).getTime() <= now.getTime()) return "EXPIRED";
  return "OPEN";
}

/** UC08/UC09: the Apply button is enabled only for open jobs. */
export function canApply(job: AvailabilityInput, now: Date = new Date()): boolean {
  return getAvailability(job, now) === "OPEN";
}

/** UC06: Explore lists only jobs that are currently open. */
export function isListedInExplore(job: AvailabilityInput, now: Date = new Date()): boolean {
  return getAvailability(job, now) === "OPEN";
}

/** Text of the status box on the Job Details screen. */
export const AVAILABILITY_TEXT: Record<JobAvailability, { title: string; detail: string }> = {
  OPEN: { title: "Published", detail: "Accepting applications" },
  CLOSED: { title: "Closed", detail: "No longer accepting applications" },
  EXPIRED: { title: "Expired", detail: "The application deadline has passed" },
  HIDDEN: { title: "Unavailable", detail: "This listing is currently hidden" },
};