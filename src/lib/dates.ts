/**
 * Date formatting for the UI. Timestamps from the API are UTC ISO strings;
 * users see them in Vietnam time (UTC+07:00), as in the UI design.
 * Written by hand because Intl support differs between devices.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, "0");

/** Shift the instant so that the getUTC* methods return Vietnam local time. */
function toVietnamTime(iso: string): Date | null {
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? null : new Date(ms + VIETNAM_OFFSET_MS);
}

/** "30 Nov 2026" */
export function formatDate(iso: string): string {
  const d = toVietnamTime(iso);
  if (!d) return iso;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** "30 Nov 2026 · 23:59 (UTC+07:00)" */
export function formatDateTime(iso: string): string {
  const d = toVietnamTime(iso);
  if (!d) return iso;
  return `${formatDate(iso)} · ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} (UTC+07:00)`;
}