import { errorMessage, fieldErrors } from "@/shared/api/client";
import type { PickedFile } from "@/features/cvs/api";
import type { CVResponse } from "@/shared/types/api";
import { MAX_CV_BYTES } from "@/shared/lib/validation";

/** At most this many pages per scan, so the pictures held in memory stay small. */
export const MAX_SCAN_PAGES = 20;

/** JPEG quality of each captured page (0 to 1). */
export const SCAN_QUALITY = 0.6;

/** A new list with the page at `from` moved to `to`. Out-of-range or no-op moves return the same list. */
export function movePage(pages: string[], from: number, to: number): string[] {
  const inRange = (i: number) => Number.isInteger(i) && i >= 0 && i < pages.length;
  if (!inRange(from) || !inRange(to) || from === to) return pages;
  const next = [...pages];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** A new list without the page at `index`; an index outside the list returns the same list. */
export function removePage(pages: string[], index: number): string[] {
  if (!Number.isInteger(index) || index < 0 || index >= pages.length) return pages;
  return pages.filter((_, i) => i !== index);
}

/** One A4 page per picture; every page after the first starts on a new sheet. */
export function pagesHtml(base64Jpegs: string[]): string {
  const sheets = base64Jpegs
    .map((data, i) => {
      const style = i === 0 ? "" : ' style="page-break-before: always"';
      return `<div class="sheet"${style}><img src="data:image/jpeg;base64,${data}" /></div>`;
    })
    .join("");
  return (
    "<html><head><meta charset=\"utf-8\" /><style>" +
    "@page { size: A4; margin: 0 }" +
    "body { margin: 0 }" +
    ".sheet { width: 100%; height: 100vh; display: flex; align-items: center; justify-content: center }" +
    "img { max-width: 100%; max-height: 100%; object-fit: contain }" +
    `</style></head><body>${sheets}</body></html>`
  );
}

/** The name given to the new CV: what the student typed, or a dated default. */
export function scanName(typed: string): string {
  const name = typed.trim();
  if (name) return name;
  return `Scanned CV ${new Date().toISOString().slice(0, 10)}`;
}

/** What uploadScan needs from the device and the server, passed in so it can be tested. */
export interface ScanDeps {
  print: (html: string) => Promise<{ uri: string }>;
  sizeOf: (uri: string) => Promise<number | null>;
  upload: (file: PickedFile, displayName: string) => Promise<CVResponse>;
}

export type ScanResult = { ok: true; cv: CVResponse } | { ok: false; message: string; fileError: string | null };

/**
 * Builds the PDF and uploads it. Never throws and never changes `pages`: on any failure the caller keeps
 * every captured page and shows `message` and `fileError` (the server's `fields.file`, UC05 and BR04).
 */
export async function uploadScan(pages: string[], typedName: string, deps: ScanDeps): Promise<ScanResult> {
  const name = scanName(typedName);
  try {
    const { uri } = await deps.print(pagesHtml(pages));
    const size = await deps.sizeOf(uri);
    if (size !== null && size > MAX_CV_BYTES) {
      const reason = "The scan is larger than 10 MB. Remove a page or retake it, then try again.";
      return { ok: false, message: reason, fileError: reason };
    }
    const cv = await deps.upload({ uri, name: `${name}.pdf`, mimeType: "application/pdf" }, name);
    return { ok: true, cv };
  } catch (e) {
    return { ok: false, message: errorMessage(e), fileError: fieldErrors(e).file ?? null };
  }
}
