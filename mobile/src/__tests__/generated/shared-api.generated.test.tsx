import type * as ClientModule from "@/shared/api/client";

const mockRequest = jest.fn();
jest.mock("@/shared/api/mocks", () => ({
  mockRequest: (...args: unknown[]) => mockRequest(...args),
}));

type Client = typeof ClientModule;

const BASE = "https://api.example.test";
const UNREACHABLE = "Cannot reach the server. Check your internet connection, or try again in a few minutes.";
const TIMED_OUT = "The server took too long to respond. Try again.";
const NOT_CONFIGURED = "The app is not configured: EXPO_PUBLIC_API_URL is missing or still a placeholder.";

const originalUrl = process.env.EXPO_PUBLIC_API_URL;
const originalUseMocks = process.env.EXPO_PUBLIC_USE_MOCKS;
const originalFetch = globalThis.fetch;
const originalXhr = globalThis.XMLHttpRequest;

const fetchMock = jest.fn();

class FakeXhr {
  static instances: FakeXhr[] = [];
  static onOpen: (() => void) | null = null;
  status = 0;
  responseText: string | null = "";
  upload: { onprogress: (() => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  open = jest.fn(() => FakeXhr.onOpen?.());
  setRequestHeader = jest.fn();
  send = jest.fn();
  abort = jest.fn(() => this.onabort?.());

  constructor() {
    FakeXhr.instances.push(this);
  }

  respond(status: number, text: string | null) {
    this.status = status;
    this.responseText = text;
    this.onload?.();
  }
}

function setEnv(name: "EXPO_PUBLIC_API_URL" | "EXPO_PUBLIC_USE_MOCKS", value: string | undefined) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

/** Loads a fresh copy of the module, so that constants and module state start over. */
function load({ url = BASE, useMocks = "false" }: { url?: string | null; useMocks?: string } = {}): Client {
  setEnv("EXPO_PUBLIC_API_URL", url === null ? undefined : url);
  setEnv("EXPO_PUBLIC_USE_MOCKS", useMocks);
  let client!: Client;
  jest.isolateModules(() => {
    client = require("@/shared/api/client") as Client;
  });
  return client;
}

function httpResponse(status: number, text = "") {
  return { ok: status >= 200 && status < 300, status, text: () => Promise.resolve(text) };
}

/** A fetch that stays pending until resolved by the test, and rejects when aborted. */
function pendingFetch() {
  const resolvers: ((value: ReturnType<typeof httpResponse>) => void)[] = [];
  fetchMock.mockImplementation(
    (_url: string, init: { signal: AbortSignal }) =>
      new Promise((resolve, reject) => {
        resolvers.push(resolve);
        init.signal.addEventListener("abort", () => reject(new Error("aborted")));
      }),
  );
  return resolvers;
}

function form() {
  const data = new FormData();
  data.append("name", "cv");
  return data;
}

describe("@/shared/api/client", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue(httpResponse(200, "{}"));
    mockRequest.mockReset();
    FakeXhr.instances = [];
    FakeXhr.onOpen = null;
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    globalThis.XMLHttpRequest = FakeXhr as unknown as typeof XMLHttpRequest;
  });

  afterEach(() => {
    jest.useRealTimers();
    globalThis.fetch = originalFetch;
    globalThis.XMLHttpRequest = originalXhr;
    setEnv("EXPO_PUBLIC_API_URL", originalUrl);
    setEnv("EXPO_PUBLIC_USE_MOCKS", originalUseMocks);
  });

  test("client API_URL drops trailing slashes and is empty when unset", () => {
    expect(load({ url: `${BASE}///` }).API_URL).toBe(BASE);
    expect(load({ url: null }).API_URL).toBe("");
  });

  test("client USE_MOCKS is on only for the exact string true", () => {
    expect(load({ useMocks: "true" }).USE_MOCKS).toBe(true);
    expect(load({ useMocks: "TRUE" }).USE_MOCKS).toBe(false);
    expect(load({ useMocks: "false" }).USE_MOCKS).toBe(false);
  });

  test("client ApiError keeps status, message and fields", () => {
    const { ApiError } = load();
    const plain = new ApiError(404, "Missing");
    expect(plain).toBeInstanceOf(Error);
    expect(plain).toMatchObject({ name: "ApiError", status: 404, message: "Missing" });
    expect(plain.fields).toEqual({});
    expect(new ApiError(400, "Bad", { email: "Invalid" }).fields).toEqual({ email: "Invalid" });
  });

  test("client setToken and getToken store and clear the token", () => {
    const client = load();
    expect(client.getToken()).toBeNull();
    client.setToken("abc");
    expect(client.getToken()).toBe("abc");
    client.setToken(null);
    expect(client.getToken()).toBeNull();
  });

  test("client notifyUnauthorized calls the handler only while one is set", () => {
    const client = load();
    const handler = jest.fn();
    expect(() => client.notifyUnauthorized()).not.toThrow();
    client.setUnauthorizedHandler(handler);
    client.notifyUnauthorized();
    client.setUnauthorizedHandler(null);
    client.notifyUnauthorized();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test("client errorMessage turns any thrown value into text", () => {
    const { ApiError, errorMessage } = load();
    const fallback = "Something went wrong. Please try again.";
    expect(errorMessage(new ApiError(409, "Taken"))).toBe("Taken");
    expect(errorMessage(new Error("Boom"))).toBe("Boom");
    expect(errorMessage(new Error(""))).toBe(fallback);
    expect(errorMessage("text")).toBe(fallback);
    expect(errorMessage(null)).toBe(fallback);
    // Possible defect: an ApiError with an empty message gives the UI an empty string, not the fallback.
    expect(errorMessage(new ApiError(500, ""))).toBe("");
  });

  test("client fieldErrors returns fields for an ApiError only", () => {
    const { ApiError, fieldErrors } = load();
    expect(fieldErrors(new ApiError(400, "Bad", { phone: "Required" }))).toEqual({ phone: "Required" });
    expect(fieldErrors(new Error("Bad"))).toEqual({});
    expect(fieldErrors(undefined)).toEqual({});
  });

  test("client requestWithStatus sends a GET with default headers and parses the body", async () => {
    const client = load();
    fetchMock.mockResolvedValue(httpResponse(201, '{"id":"1"}'));
    await expect(client.requestWithStatus("/jobs")).resolves.toEqual({ status: 201, data: { id: "1" } });
    expect(fetchMock).toHaveBeenCalledWith(`${BASE}/jobs`, {
      method: "GET",
      headers: { Accept: "application/json" },
      body: undefined,
      signal: expect.anything(),
    });
  });

  test("client requestWithStatus adds the bearer token and JSON body", async () => {
    const client = load();
    client.setToken("abc");
    await client.requestWithStatus("/jobs", { method: "POST", body: { title: "Dev" } });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: { Accept: "application/json", Authorization: "Bearer abc", "Content-Type": "application/json" },
      body: '{"title":"Dev"}',
    });
  });

  test("client requestWithStatus omits the token when auth is false", async () => {
    const client = load();
    client.setToken("abc");
    await client.requestWithStatus("/auth/login", { auth: false });
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Accept: "application/json" });
  });

  test("client requestWithStatus encodes the query and skips empty values but keeps zero", async () => {
    const client = load();
    await client.requestWithStatus("/jobs", { query: { q: "a b&c", city: "", page: 0, size: undefined } });
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/jobs?q=a%20b%26c&page=0`);
  });

  test("client requestWithStatus adds no question mark for an all-empty query", async () => {
    const client = load();
    await client.requestWithStatus("/jobs", { query: { q: "", page: undefined } });
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/jobs`);
  });

  test.each(["", "not json"])("client requestWithStatus gives undefined data for body '%s'", async (text) => {
    const client = load();
    fetchMock.mockResolvedValue(httpResponse(200, text));
    await expect(client.requestWithStatus("/x")).resolves.toEqual({ status: 200, data: undefined });
  });

  test.each([null, "https://<your-server>"])(
    "client requestWithStatus rejects the unconfigured URL %s without a request",
    async (url) => {
      const client = load({ url });
      await expect(client.requestWithStatus("/x")).rejects.toMatchObject({ status: 0, message: NOT_CONFIGURED });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  test.each([
    [400, "Invalid data."],
    [401, "Your session has expired. Please sign in again."],
    [403, "You are not allowed to do this."],
    [404, "Not found."],
    [409, "This action is not allowed right now."],
    [418, "Request failed (418)."],
    [499, "Request failed (499)."],
    [500, "Server error. Please try again."],
    [502, "The server is unavailable. Try again."],
    [503, "The server is unavailable. Try again."],
    [504, "The server is unavailable. Try again."],
  ])("client requestWithStatus uses the default message for status %i", async (status, message) => {
    const client = load();
    fetchMock.mockResolvedValue(httpResponse(status, "<html>"));
    await expect(client.requestWithStatus("/x")).rejects.toMatchObject({ status, message, fields: {} });
  });

  test("client requestWithStatus uses the server message and fields", async () => {
    const client = load();
    fetchMock.mockResolvedValue(httpResponse(400, '{"message":"Check the form","fields":{"email":"Invalid"}}'));
    await expect(client.requestWithStatus("/x")).rejects.toMatchObject({
      status: 400,
      message: "Check the form",
      fields: { email: "Invalid" },
    });
  });

  test.each(['{"message":"","fields":"oops"}', '{"message":5}', '"text"', "null"])(
    "client requestWithStatus ignores the malformed error body %s",
    async (text) => {
      const client = load();
      fetchMock.mockResolvedValue(httpResponse(400, text));
      await expect(client.requestWithStatus("/x")).rejects.toMatchObject({ message: "Invalid data.", fields: {} });
    },
  );

  test("client requestWithStatus calls the unauthorized handler on an authenticated 401", async () => {
    const client = load();
    const handler = jest.fn();
    client.setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(httpResponse(401));
    // The handler runs even though no token is set; only the auth option is checked.
    await expect(client.requestWithStatus("/x")).rejects.toMatchObject({ status: 401 });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  test.each([
    [401, false],
    [403, true],
  ])("client requestWithStatus keeps the session on status %i with auth %s", async (status, auth) => {
    const client = load();
    const handler = jest.fn();
    client.setUnauthorizedHandler(handler);
    fetchMock.mockResolvedValue(httpResponse(status));
    await expect(client.requestWithStatus("/x", { auth })).rejects.toMatchObject({ status });
    expect(handler).not.toHaveBeenCalled();
  });

  test("client requestWithStatus reports a network failure as status 0", async () => {
    const client = load();
    fetchMock.mockRejectedValue(new TypeError("Network request failed"));
    const error = await client.requestWithStatus("/x").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(client.ApiError);
    expect(error).toMatchObject({ status: 0, message: UNREACHABLE });
  });

  test("client requestWithStatus times out at exactly 60 seconds", async () => {
    const client = load();
    pendingFetch();
    const assertion = expect(client.requestWithStatus("/x")).rejects.toMatchObject({ status: 0, message: TIMED_OUT });
    const { signal } = fetchMock.mock.calls[0][1];
    await jest.advanceTimersByTimeAsync(59_999);
    expect(signal.aborted).toBe(false);
    await jest.advanceTimersByTimeAsync(1);
    expect(signal.aborted).toBe(true);
    await assertion;
  });

  test("client requestWithStatus clears the timeout after an answer", async () => {
    const client = load();
    await client.requestWithStatus("/x");
    await jest.advanceTimersByTimeAsync(60_000);
    expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(false);
  });

  test("client subscribeToSlowRequests reports true at 5 seconds and false when done", async () => {
    const client = load();
    const listener = jest.fn();
    const resolvers = pendingFetch();
    client.subscribeToSlowRequests(listener);
    const result = client.requestWithStatus("/x");
    await jest.advanceTimersByTimeAsync(4_999);
    expect(listener).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(listener.mock.calls).toEqual([[true]]);
    resolvers[0](httpResponse(200));
    await result;
    expect(listener.mock.calls).toEqual([[true], [false]]);
  });

  test("client subscribeToSlowRequests reports once for overlapping slow requests", async () => {
    const client = load();
    const listener = jest.fn();
    const resolvers = pendingFetch();
    client.subscribeToSlowRequests(listener);
    const first = client.requestWithStatus("/a");
    const second = client.requestWithStatus("/b");
    await jest.advanceTimersByTimeAsync(5_000);
    resolvers[0](httpResponse(200));
    await first;
    expect(listener.mock.calls).toEqual([[true]]);
    resolvers[1](httpResponse(200));
    await second;
    expect(listener.mock.calls).toEqual([[true], [false]]);
  });

  test("client subscribeToSlowRequests stays silent for fast requests and after unsubscribing", async () => {
    const client = load();
    const listener = jest.fn();
    client.subscribeToSlowRequests(listener);
    await client.requestWithStatus("/fast");
    await jest.advanceTimersByTimeAsync(5_000);
    client.subscribeToSlowRequests(null);
    const resolvers = pendingFetch();
    const slow = client.requestWithStatus("/slow");
    await jest.advanceTimersByTimeAsync(5_000);
    resolvers[0](httpResponse(200));
    await expect(slow).resolves.toMatchObject({ status: 200 });
    expect(listener).not.toHaveBeenCalled();
  });

  test("client requestWithStatus uploads FormData through XMLHttpRequest", async () => {
    const client = load();
    client.setToken("abc");
    const body = form();
    const result = client.requestWithStatus("/cvs", { method: "POST", body });
    const xhr = FakeXhr.instances[0];
    xhr.respond(201, '{"id":"cv1"}');
    await expect(result).resolves.toEqual({ status: 201, data: { id: "cv1" } });
    expect(xhr.open).toHaveBeenCalledWith("POST", `${BASE}/cvs`);
    expect(xhr.setRequestHeader.mock.calls).toEqual([
      ["Accept", "application/json"],
      ["Authorization", "Bearer abc"],
    ]);
    expect(xhr.send).toHaveBeenCalledWith(body);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    [199, false],
    [300, false],
    [413, false],
  ])("client requestWithStatus rejects an upload answered with status %i", async (status) => {
    const client = load();
    const result = client.requestWithStatus("/cvs", { method: "POST", body: form() });
    FakeXhr.instances[0].respond(status, '{"message":"Upload refused"}');
    await expect(result).rejects.toMatchObject({ status, message: "Upload refused" });
  });

  test("client requestWithStatus accepts upload status 299 with a null responseText", async () => {
    const client = load();
    const result = client.requestWithStatus("/cvs", { method: "POST", body: form() });
    FakeXhr.instances[0].respond(299, null);
    await expect(result).resolves.toEqual({ status: 299, data: undefined });
  });

  test("client requestWithStatus reports an upload network error", async () => {
    const client = load();
    const result = client.requestWithStatus("/cvs", { method: "POST", body: form() });
    FakeXhr.instances[0].onerror?.();
    await expect(result).rejects.toMatchObject({ status: 0, message: UNREACHABLE });
  });

  test("client requestWithStatus restarts the 90 second upload timeout on progress", async () => {
    const client = load();
    const listener = jest.fn();
    client.subscribeToSlowRequests(listener);
    const assertion = expect(
      client.requestWithStatus("/cvs", { method: "POST", body: form() }),
    ).rejects.toMatchObject({ status: 0, message: TIMED_OUT });
    const xhr = FakeXhr.instances[0];
    await jest.advanceTimersByTimeAsync(89_999);
    xhr.upload.onprogress?.();
    await jest.advanceTimersByTimeAsync(89_999);
    expect(xhr.abort).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(xhr.abort).toHaveBeenCalledTimes(1);
    await assertion;
    expect(listener).not.toHaveBeenCalled();
  });

  test("client requestWithStatus does not send an upload that is already aborted", async () => {
    const client = load();
    FakeXhr.onOpen = () => jest.advanceTimersByTime(90_000);
    await expect(client.requestWithStatus("/cvs", { method: "POST", body: form() })).rejects.toMatchObject({
      status: 0,
      message: TIMED_OUT,
    });
    expect(FakeXhr.instances[0].send).not.toHaveBeenCalled();
  });

  test("client request returns only the body", async () => {
    const client = load();
    fetchMock.mockResolvedValue(httpResponse(200, "[1,2]"));
    await expect(client.request("/x")).resolves.toEqual([1, 2]);
  });

  test("client request throws the ApiError of a failed call", async () => {
    const client = load();
    fetchMock.mockResolvedValue(httpResponse(404));
    await expect(client.request("/x")).rejects.toMatchObject({ status: 404, message: "Not found." });
  });

  test("client requestWithStatus returns the fake answer in mock mode", async () => {
    const client = load({ useMocks: "true" });
    client.setToken("mock-token-1");
    mockRequest.mockReturnValue({ status: 200, data: "fake" });
    await expect(client.requestWithStatus("/jobs", { query: { page: 1 } })).resolves.toEqual({
      status: 200,
      data: "fake",
    });
    expect(mockRequest).toHaveBeenCalledWith("GET", "/jobs", undefined, { page: 1 }, "mock-token-1");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("client requestWithStatus passes no token to the fake data when auth is false", async () => {
    const client = load({ useMocks: "true" });
    client.setToken("mock-token-1");
    mockRequest.mockReturnValue(null);
    await client.requestWithStatus("/auth/login", { method: "POST", auth: false });
    expect(mockRequest).toHaveBeenCalledWith("POST", "/auth/login", undefined, undefined, null);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("client requestWithStatus falls back to the backend for a real token in mock mode", async () => {
    const client = load({ useMocks: "true" });
    client.setToken("real");
    mockRequest.mockReturnValue(null);
    await expect(client.requestWithStatus("/x")).resolves.toEqual({ status: 200, data: {} });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("client requestWithStatus blocks a fake token from reaching the backend", async () => {
    const client = load({ useMocks: "true" });
    client.setToken("mock-token-1");
    mockRequest.mockReturnValue(null);
    await expect(client.requestWithStatus("/x")).rejects.toMatchObject({
      status: 0,
      message: "Not available in fake-data mode.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.each([
    [401, true, 1],
    [401, false, 0],
    [403, true, 0],
  ])("client requestWithStatus handles a fake %i with auth %s", async (status, auth, calls) => {
    const client = load({ useMocks: "true" });
    const handler = jest.fn();
    client.setUnauthorizedHandler(handler);
    mockRequest.mockImplementation(() => {
      throw new client.ApiError(status, "Fake failure");
    });
    await expect(client.requestWithStatus("/x", { auth })).rejects.toMatchObject({ status, message: "Fake failure" });
    expect(handler).toHaveBeenCalledTimes(calls);
  });

  test("client requestWithStatus ignores the fake data when the switch is off", async () => {
    const client = load();
    await client.requestWithStatus("/x");
    expect(mockRequest).not.toHaveBeenCalled();
  });
});
