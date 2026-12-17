import { request } from "@/shared/api/client";
import type { StudentProfile, StudentProfileInput } from "@/shared/types/api";

/** GET /profile (UC03): the student's profile. `complete` is false until name and contact email are set. */
export function getProfile(): Promise<StudentProfile> {
  return request<StudentProfile>("/profile");
}

/**
 * PUT /profile (UC03): replaces the whole profile, portfolio links included.
 * 400 with `fields` naming every problem (nothing is saved). Earlier applications keep their snapshots (BR06).
 */
export function saveProfile(body: StudentProfileInput): Promise<StudentProfile> {
  return request<StudentProfile>("/profile", { method: "PUT", body });
}
