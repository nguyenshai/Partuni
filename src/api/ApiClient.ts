import { ApiError, kindFromStatus } from "./errors";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RequestOptions {
  method?: Method;
  body?: unknown;
  /** Send the bearer token (default true). Use false for /auth/register and /auth/login. */
  auth?: boolean;
  /** Automatic retries on network errors or timeouts. Default: 2 for GET, 0 otherwise. */
  retries?: number;
  timeoutMs?: number;
}

type CallOptions = Omit<RequestOptions, "method" | "body">;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function readMessage(data: unknown): string | undefined {
  if (typeof data === "object" && data !== null && "message" in data) {
    const m = (data as { message?: unknown }).message;
    if (typeof m === "string") return m;
  }
  return undefined;
}

/**
 * Single entry point for all HTTPS calls to the backend REST API (SAD 4.1).
 * - adds the bearer token
 * - converts failures to ApiError with a user-friendly message
 * - retries idempotent GET requests on network problems
 */
export class ApiClient {
  private token: string | null = null;
  private onUnauthorized: (() => void) | null = null;

  constructor(
    private readonly baseUrl: string,
    private readonly defaultTimeoutMs = 15000,
  ) {}

  setToken(token: string | null) {
    this.token = token;
  }

  setUnauthorizedHandler(handler: (() => void) | null) {
    this.onUnauthorized = handler;
  }

  get<T>(path: string, opts: CallOptions = {}) {
    return this.request<T>(path, { ...opts, method: "GET" });
  }

  post<T>(path: string, body?: unknown, opts: CallOptions = {}) {
    return this.request<T>(path, { ...opts, method: "POST", body });
  }

  put<T>(path: string, body?: unknown, opts: CallOptions = {}) {
    return this.request<T>(path, { ...opts, method: "PUT", body });
  }

  del<T>(path: string, opts: CallOptions = {}) {
    return this.request<T>(path, { ...opts, method: "DELETE" });
  }

  async request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    const method = opts.method ?? "GET";
    const auth = opts.auth ?? true;
    const maxRetries = opts.retries ?? (method === "GET" ? 2 : 0);
    const timeoutMs = opts.timeoutMs ?? this.defaultTimeoutMs;

    let attempt = 0;
    for (;;) {
      try {
        return await this.once<T>(path, method, opts.body, auth, timeoutMs);
      } catch (e) {
        const err = e instanceof ApiError ? e : new ApiError("unknown", 0);
        const retryable = err.kind === "network" || err.kind === "timeout";
        if (retryable && attempt < maxRetries) {
          attempt += 1;
          await sleep(500 * attempt);
          continue;
        }
        throw err;
      }
    }
  }

  private async once<T>(
    path: string,
    method: Method,
    body: unknown,
    auth: boolean,
    timeoutMs: number,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && this.token) headers.Authorization = `Bearer ${this.token}`;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch {
      throw new ApiError(controller.signal.aborted ? "timeout" : "network", 0);
    } finally {
      clearTimeout(timer);
    }

    const text = await res.text();
    let data: unknown;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = undefined;
      }
    }

    if (res.ok) return data as T;

    if (res.status === 401 && auth) this.onUnauthorized?.();
    throw new ApiError(kindFromStatus(res.status), res.status, readMessage(data), auth);
  }
}
