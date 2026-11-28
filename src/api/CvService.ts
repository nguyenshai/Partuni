import { USE_MOCK } from "../config";
import type { CvSummary } from "../types/cv";
import { api } from "./client";
import { mockListCvs } from "./mockCvs";

/**
 * CV endpoints for students (see "PartUni API Contract"):
 *   GET /cvs  -> 200 CvSummary[]  (CVs that were not removed from the library)
 */

/** UC04: the student's saved PDF CVs. */
export async function listCvs(): Promise<CvSummary[]> {
  if (USE_MOCK) return mockListCvs();
  return api.get<CvSummary[]>("/cvs");
}