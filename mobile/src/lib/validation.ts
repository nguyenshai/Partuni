// Client-side checks done before calling the backend. The server checks everything again.

export const MAX_COVER_NOTE = 1000;
export const MAX_CV_BYTES = 10 * 1024 * 1024;

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** 8–72 characters and not only whitespace (api.md limits). */
export function passwordProblem(value: string): string | null {
  if (!value || !value.trim()) return "Password is required";
  if (value.length < 8 || value.length > 72) return "Password must be 8 to 72 characters";
  return null;
}

/** Removes spaces, dots, dashes and parentheses from a phone number. */
export function normalizePhone(value: string): string {
  return value.replace(/[\s.\-()]/g, "");
}

/** 0 + 9 digits (0901234567) or +84 + 9 digits, after normalizePhone. */
export function isValidPhone(value: string): boolean {
  return /^(0|\+84)[0-9]{9}$/.test(normalizePhone(value));
}

export const PHONE_MESSAGE = "Phone must be 0 followed by 9 digits, or +84 followed by 9 digits.";

/** A real calendar date written as YYYY-MM-DD. */
export function isValidDate(value: string): boolean {
  const v = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Empty → undefined; otherwise a whole number ≥ 0, or NaN when invalid.
 * Accepts plain digits ("1500000") or correct thousands groups ("1.500.000", "1,500,000", "1 500 000").
 * Decimals such as "1.5" or "2,5" are rejected instead of being read as 15 or 25.
 */
export function parseMoney(value: string): number | undefined {
  const v = value.trim();
  if (!v) return undefined;
  if (!/^\d+$/.test(v) && !/^\d{1,3}([.,\s]\d{3})+$/.test(v)) return NaN;
  return Number(v.replace(/[.,\s]/g, ""));
}

/** "React, sql , React" → ["React", "sql"] (trimmed, duplicates removed ignoring case). */
export function parseSkills(value: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.split(",")) {
    const s = raw.trim();
    if (s && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      out.push(s);
    }
  }
  return out;
}

/** Trimmed text, or null when blank. */
export function blankToNull(value: string): string | null {
  const v = value.trim();
  return v ? v : null;
}

/** Longest suspension or reactivation reason the server accepts (UC17). */
export const MAX_REASON = 500;
