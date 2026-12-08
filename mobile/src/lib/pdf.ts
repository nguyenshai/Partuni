import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { API_URL, ApiError, USE_MOCKS, getToken, notifyUnauthorized } from "@/api/client";

/** Characters outside [\w.\- ] become "_"; ".pdf" is added when missing. */
function safeFileName(fileName: string): string {
  const cleaned = fileName.replace(/[^\w.\- ]/g, "_");
  return /\.pdf$/i.test(cleaned) ? cleaned : `${cleaned}.pdf`;
}

function statusMessage(status: number): string {
  switch (status) {
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You are not allowed to open this CV.";
    case 404:
      return "The CV could not be found.";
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
    throw new ApiError(0, "Cannot reach the server. Check your internet connection and try again.");
  }

  if (result.status !== 200) {
    // The body of an error response was saved as a file; remove it.
    try {
      await FileSystem.deleteAsync(result.uri, { idempotent: true });
    } catch {
      // Cleanup is best effort; the real error below matters more.
    }
    if (result.status === 401) notifyUnauthorized();
    throw new ApiError(result.status, statusMessage(result.status));
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new ApiError(0, "Opening files is not available on this device.");
  }
  await Sharing.shareAsync(result.uri, { mimeType: "application/pdf" });
}
