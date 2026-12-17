import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { API_URL, ApiError, USE_MOCKS, getToken, notifyUnauthorized } from "@/shared/api/client";

/** Characters outside [\w.\- ] become "_"; ".pdf" is added when missing. */
function safeFileName(fileName: string): string {
  const cleaned = fileName.replace(/[^\w.\- ]/g, "_");
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
}

/** Best-effort delete: a cleanup failure must never hide the real error. */
async function removeQuietly(uri: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // ignored on purpose
  }
}

function statusMessage(status: number): string {
  switch (status) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You are not allowed to open this CV.";
    case 404:
      return "The CV could not be found.";
    case 502:
    case 503:
    case 504:
      return "The server is unavailable. Try again.";
    default:
      return `Could not open the CV (${status}).`;
  }
}

/**
 * Downloads a protected PDF with the session token, then hands it to the system share/open sheet.
 * Uses the legacy downloadAsync because it accepts request headers and reports the HTTP status.
 * Throws ApiError on any failure.
 */
export async function openPdf(path: string, fileName: string): Promise<void> {
  if (USE_MOCKS) throw new ApiError(0, "Opening PDFs is not available in fake-data mode.");
  if (!API_URL || API_URL.includes("<")) {
    throw new ApiError(0, "The app is not configured: EXPO_PUBLIC_API_URL is missing or still a placeholder.");
  }

  const target = `${FileSystem.cacheDirectory ?? ""}${safeFileName(fileName)}`;
  const token = getToken();

  let result: { status: number; uri: string };
  try {
    result = await FileSystem.downloadAsync(API_URL + path, target, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    // A dropped connection can leave a partial file behind.
    await removeQuietly(target);
    throw new ApiError(0, "Cannot reach the server. Check your internet connection, or try again in a few minutes.");
  }

  if (result.status !== 200) {
    // The body of an error response was saved as a file; remove it.
    await removeQuietly(result.uri);
    if (result.status === 401) notifyUnauthorized();
    throw new ApiError(result.status, statusMessage(result.status));
  }

  let canShare = false;
  try {
    canShare = await Sharing.isAvailableAsync();
  } catch {
    canShare = false;
  }
  if (!canShare) {
    await removeQuietly(result.uri);
    throw new ApiError(0, "Opening files is not available on this device.");
  }

  try {
    await Sharing.shareAsync(result.uri, { mimeType: "application/pdf" });
  } catch {
    await removeQuietly(result.uri);
    throw new ApiError(0, "Could not open the CV on this device.");
  }
}
