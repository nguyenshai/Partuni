import type { EmploymentType, WorkArrangement, JobState, ApplicationStatus, JobAvailability, PayPeriod } from "@/shared/types/api";

/** Vietnam time is UTC+07:00 with no daylight saving. */
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** Shifts a UTC ISO string to Vietnam time; null if missing or invalid. */
function toVn(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t + VN_OFFSET_MS);
}

/** "30/11/2026 23:59 (UTC+7)". */
export function formatDateTime(iso: string | null | undefined): string {
  const d = toVn(iso);
  if (!d) return "—";
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(
    d.getUTCHours(),
  )}:${pad(d.getUTCMinutes())} (UTC+7)`;
}

/** "30/11/2026". */
export function formatDate(iso: string | null | undefined): string {
  const d = toVn(iso);
  if (!d) return "—";
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** UTC ISO deadline → "YYYY-MM-DD" in Vietnam time, for the deadline text field. */
export function deadlineToInput(iso: string | null | undefined): string {
  const d = toVn(iso);
  if (!d) return "";
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** "YYYY-MM-DD" → 23:59 Vietnam time that day = "YYYY-MM-DDT16:59:00Z". Call isValidDate first. */
export function inputToDeadline(date: string): string {
  return `${date.trim()}T16:59:00Z`;
}

/** 1536000 → "1.5 MB". */
export function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export const PAY_PERIODS: PayPeriod[] = ["MONTH", "HOUR"];

export const PAY_PERIOD_LABELS: Record<PayPeriod, string> = {
  MONTH: "Per month",
  HOUR: "Per hour",
};

/** Unit shown beside salary amounts and in salary field labels. */
export function salaryUnit(period: PayPeriod): string {
  return period === "HOUR" ? "VND/hour" : "VND/month";
}

export const EMPLOYMENT_LABELS: Record<EmploymentType, string> = {
  PART_TIME: "Part-time",
  INTERNSHIP: "Internship",
  FULL_TIME: "Full-time",
};

export const ARRANGEMENT_LABELS: Record<WorkArrangement, string> = {
  ON_SITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
};

export const STATE_LABELS: Record<JobState, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CLOSED: "Closed",
};

export const AVAILABILITY_LABELS: Record<JobAvailability, string> = {
  OPEN: "Open",
  CLOSED: "Closed",
  EXPIRED: "Expired",
  UNAVAILABLE: "Unavailable",
};

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};
