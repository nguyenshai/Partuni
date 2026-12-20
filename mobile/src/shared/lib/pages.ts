/** Page size for "Load more" lists (UC06 A3, UC13 A3). */
export const PAGE_SIZE = 20;

/** Appends the next page, skipping rows already shown (a new record can shift the server's pages). */
export function appendPage<T>(old: T[], next: T[], id: (t: T) => string): T[] {
  const seen = new Set(old.map(id));
  return [...old, ...next.filter((t) => !seen.has(id(t)))];
}
