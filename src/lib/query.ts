/**
 * Builds a URL query string such as "?keyword=java&city=Ha%20Noi".
 * Empty, blank and null values are left out. Returns "" when nothing is left.
 */
export function buildQuery(params: Record<string, string | null | undefined>): string {
  const parts: string[] = [];
  for (const [key, raw] of Object.entries(params)) {
    if (raw === null || raw === undefined) continue;
    const value = raw.trim();
    if (value === "") continue;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}