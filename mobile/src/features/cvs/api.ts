import { request } from "@/shared/api/client";
import type { CVResponse } from "@/shared/types/api";

/** GET /cvs (UC04): the student's CVs, newest first. */
export function listCvs(): Promise<CVResponse[]> {
  return request<CVResponse[]>("/cvs");
}

export type PickedFile = { uri: string; name: string; mimeType?: string | null };

/** POST /cvs multipart (`file`, optional `displayName`) → 201. 400 with fields.file for a bad PDF. */
export function uploadCv(file: PickedFile, displayName?: string): Promise<CVResponse> {
  const form = new FormData();
  // React Native's FormData accepts {uri, name, type} for a file part. client.ts sends FormData
  // with XMLHttpRequest, because expo/fetch (the global fetch in SDK 58) rejects this shape (DEF-01).
  form.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || "application/pdf",
  } as unknown as Blob);
  if (displayName && displayName.trim()) form.append("displayName", displayName.trim());
  return request<CVResponse>("/cvs", { method: "POST", body: form });
}

/** PATCH /cvs/{id} (UC04 A2). 400 with fields.displayName for a blank or too long name. */
export function renameCv(id: string, displayName: string): Promise<CVResponse> {
  return request<CVResponse>(`/cvs/${encodeURIComponent(id)}`, { method: "PATCH", body: { displayName } });
}

/** DELETE /cvs/{id} → 204. Archives the CV; earlier applications keep it. */
export async function deleteCv(id: string): Promise<void> {
  await request<void>(`/cvs/${encodeURIComponent(id)}`, { method: "DELETE" });
}

/** Path of an own CV's PDF: GET /cvs/{id}/download (UC04 A2). */
export function cvDownloadPath(id: string): string {
  return `/cvs/${encodeURIComponent(id)}/download`;
}
