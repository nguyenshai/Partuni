import type { ErrorBody } from "@/shared/types/api";

/** Backend base URL, e.g. https://partuni.werfish.site (trailing slashes removed). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

/** Fake-data switch for development builds: answers the v1.2 routes from memory (see mocks/). */
export const USE_MOCKS = process.env.EXPO_PUBLIC_USE_MOCKS === "true";

/** Long enough for a sleeping server to start up (about a minute at worst) before the first answer. */
const TIMEOUT_MS = 60_000;
/** A normal request with no answer after this long is probably waiting for the server to wake up. */
const SLOW_NOTICE_MS = 5_000;
/** For uploads this is the longest silence allowed, not the total time: every progress event restarts it. */
const UPLOAD_TIMEOUT_MS = 90_000;

/** Every failure thrown by `request` is an ApiError. `status` 0 means no HTTP response. */
export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields ?? {};
  }
}

/** The fake-data module, loaded on the first request when the switch is on (never in release builds). */
let mocks: typeof import("./mocks") | undefined;
let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setToken(value: string | null) {
  token = value;
}

/** The current bearer token, or null when signed out. */
export function getToken(): string | null {
  return token;
}

let slowCount = 0;
let slowListener: ((slow: boolean) => void) | null = null;

/** Tells the listener `true` when a request has waited past SLOW_NOTICE_MS, `false` when none is waiting. */
export function subscribeToSlowRequests(listener: ((slow: boolean) => void) | null) {
  slowListener = listener;
}

function changeSlowCount(delta: 1 | -1) {
  const wasSlow = slowCount > 0;
  slowCount += delta;
  const isSlow = slowCount > 0;
  if (wasSlow !== isSlow && slowListener) slowListener(isSlow);
}

/** Set by AuthContext: a 401 on an authenticated call clears the session. */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

/** Signs the user out as a 401 on an authenticated call would (for code that bypasses `request`). */
export function notifyUnauthorized(): void {
  if (onUnauthorized) onUnauthorized();
}

/** Turns any thrown value into a message for the UI. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error && e.message) return e.message;
  return "Something went wrong. Please try again.";
}

/** Per-field reasons from a 400 response (empty for anything else). */
export function fieldErrors(e: unknown): Record<string, string> {
  return e instanceof ApiError ? e.fields : {};
}

function defaultMessage(status: number): string {
  switch (status) {
    case 400:
      return "Invalid data.";
    case 401:
      return "Your session has expired. Please sign in again.";
    case 403:
      return "You are not allowed to do this.";
    case 404:
      return "Not found.";
    case 409:
      return "This action is not allowed right now.";
    case 502:
    case 503:
    case 504:
      return "The server is unavailable. Try again.";
    default:
      return status >= 500 ? "Server error. Please try again." : `Request failed (${status}).`;
  }
}

/** The parts of an HTTP response that requestWithStatus reads. */
type RawResponse = { ok: boolean; status: number; text: string };

async function sendWithFetch(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: string | undefined,
  signal: AbortSignal,
): Promise<RawResponse> {
  const res = await fetch(url, { method, headers, body, signal });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

/**
 * Multipart uploads go through XMLHttpRequest (DEF-01). Expo SDK 58 replaces the global fetch
 * with expo/fetch, which rejects React Native's {uri, name, type} file parts with
 * "Unsupported FormDataPart implementation". React Native's XMLHttpRequest reads the file
 * from its uri natively and sets the multipart boundary itself.
 */
function sendWithXhr(
  url: string,
  method: string,
  headers: Record<string, string>,
  body: FormData,
  signal: AbortSignal,
  onProgress: () => void,
): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    for (const [key, value] of Object.entries(headers)) xhr.setRequestHeader(key, value);
    xhr.onload = () =>
      resolve({ ok: xhr.status >= 200 && xhr.status < 300, status: xhr.status, text: xhr.responseText ?? "" });
    xhr.onerror = () => reject(new Error("Network request failed"));
    xhr.onabort = () => reject(new Error("Request aborted"));
    if (xhr.upload) xhr.upload.onprogress = onProgress;
    if (signal.aborted) {
      reject(new Error("Request aborted"));
      return;
    }
    signal.addEventListener("abort", () => xhr.abort());
    xhr.send(body);
  });
}

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** false for /auth/*: no bearer token, and a 401 there means a wrong password, not an expired session. */
  auth?: boolean;
};

export type ApiResult<T> = { status: number; data: T };

/** Sends one request. Resolves with the status and parsed JSON body, or throws ApiError. */
export async function requestWithStatus<T>(path: string, options: Options = {}): Promise<ApiResult<T>> {
  const { method = "GET", body, query, auth = true } = options;

  // The env comparison is inlined so Metro folds it to `false` in release builds and drops the
  // require (and with it the seed accounts and passwords in mocks/fixtures.ts) from the bundle.
  if (process.env.EXPO_PUBLIC_USE_MOCKS === "true") {
    mocks ??= require("./mocks") as typeof import("./mocks");
    try {
      const mocked = mocks.mockRequest(method, path, body, query, auth ? token : null);
      if (mocked) return mocked as ApiResult<T>;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401 && auth && onUnauthorized) onUnauthorized();
      throw e;
    }
    if (auth && token && token.startsWith("mock-token-")) {
      // A fake token would get a real 401 from the backend and sign the user out.
      throw new ApiError(0, "Not available in fake-data mode.");
    }
  }

  if (!API_URL || API_URL.includes("<")) {
    // Empty, or still an unfilled "<...>" placeholder.
    throw new ApiError(0, "The app is not configured: EXPO_PUBLIC_API_URL is missing or still a placeholder.");
  }

  let url = API_URL + path;
  if (query) {
    const parts = Object.entries(query)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
    if (parts.length > 0) url += "?" + parts.join("&");
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let payload: FormData | string | undefined;
  if (body instanceof FormData) {
    // No manual Content-Type: fetch adds the multipart boundary itself.
    payload = body;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const startTimer = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, payload instanceof FormData ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS);
  };
  startTimer();

  // Uploads are slow by nature, so only normal requests can trigger the "waiting for the server" notice.
  let slowTimer: ReturnType<typeof setTimeout> | undefined;
  let counted = false;
  if (!(payload instanceof FormData)) {
    slowTimer = setTimeout(() => {
      counted = true;
      changeSlowCount(1);
    }, SLOW_NOTICE_MS);
  }

  let response: RawResponse;
  try {
    response =
      payload instanceof FormData
        ? await sendWithXhr(url, method, headers, payload, controller.signal, startTimer)
        : await sendWithFetch(url, method, headers, payload, controller.signal);
  } catch {
    throw new ApiError(
      0,
      timedOut
        ? "The server took too long to respond. Try again."
        : "Cannot reach the server. Check your internet connection, or try again in a few minutes.",
    );
  } finally {
    clearTimeout(timer);
    clearTimeout(slowTimer);
    if (counted) changeSlowCount(-1);
  }

  const text = response.text;
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }
  }

  if (!response.ok) {
    const err = (data && typeof data === "object" ? data : {}) as Partial<ErrorBody>;
    const message =
      typeof err.message === "string" && err.message ? err.message : defaultMessage(response.status);
    const fields = err.fields && typeof err.fields === "object" ? err.fields : undefined;
    if (response.status === 401 && auth && onUnauthorized) onUnauthorized();
    throw new ApiError(response.status, message, fields);
  }

  return { status: response.status, data: data as T };
}

/** Same as requestWithStatus, returning only the body. */
export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const result = await requestWithStatus<T>(path, options);
  return result.data;
}
