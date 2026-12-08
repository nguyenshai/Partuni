/** Longest optional message a recruiter can attach to a decision (api.md UC15). */
export const MAX_DECISION_MESSAGE = 500;

/** UC16: mailto link with the job title as the subject. */
export function mailtoUrl(email: string, jobTitle: string | null): string {
  // Encode the address so "+" or "?" cannot change the link; keep "@" readable for mail apps.
  return `mailto:${encodeURIComponent(email).replace(/%40/g, "@")}?subject=${encodeURIComponent(jobTitle ?? "PartUni application")}`;
}

/** UC16: tel link for the dialer. */
export function telUrl(phone: string): string {
  return `tel:${phone}`;
}
