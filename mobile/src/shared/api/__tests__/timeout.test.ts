type ClientModule = typeof import("@/shared/api/client");

let client: ClientModule;
let xhrAborted: boolean;
let lastXhr: SilentXhr;

/** A server that never answers: the request only ends when the client aborts it. */
class SilentXhr {
  onabort: (() => void) | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  upload: { onprogress: (() => void) | null } = { onprogress: null };
  constructor() {
    lastXhr = this;
  }
  open() {}
  setRequestHeader() {}
  send() {}
  abort() {
    xhrAborted = true;
    this.onabort?.();
  }
}

const silentFetch = (_url: string, init: { signal: AbortSignal }) =>
  new Promise((_resolve, reject) => {
    init.signal.addEventListener("abort", () => reject(new Error("aborted")));
  });

const realFetch = globalThis.fetch;
const realXhr = globalThis.XMLHttpRequest;

beforeEach(() => {
  jest.useFakeTimers();
  xhrAborted = false;
  process.env.EXPO_PUBLIC_USE_MOCKS = "false";
  process.env.EXPO_PUBLIC_API_URL = "http://x";
  globalThis.XMLHttpRequest = SilentXhr as unknown as typeof XMLHttpRequest;
  globalThis.fetch = silentFetch as unknown as typeof fetch;
  jest.isolateModules(() => {
    client = require("@/shared/api/client");
  });
});

afterEach(() => {
  jest.useRealTimers();
  globalThis.fetch = realFetch;
  globalThis.XMLHttpRequest = realXhr;
});

/** Starts a request and records how it ended, without waiting for it. */
function track(promise: Promise<unknown>) {
  const state: { error?: { status: number; message: string } } = {};
  promise.catch((e) => {
    state.error = e;
  });
  return state;
}

test("jsonRequest_noAnswer_abortsAfter60s", async () => {
  const state = track(client.request("/jobs"));
  await jest.advanceTimersByTimeAsync(59_000);
  expect(state.error).toBeUndefined();
  await jest.advanceTimersByTimeAsync(1_000);
  expect(state.error).toMatchObject({ status: 0, message: "The server took too long to respond. Try again." });
});

test("jsonRequest_noAnswerAfter5s_tellsListenerServerIsWaking", async () => {
  const seen: boolean[] = [];
  client.subscribeToSlowRequests((slow) => seen.push(slow));
  track(client.request("/jobs"));
  await jest.advanceTimersByTimeAsync(4_900);
  expect(seen).toEqual([]);
  await jest.advanceTimersByTimeAsync(200);
  expect(seen).toEqual([true]);
});

test("jsonRequest_slowThenAnswered_tellsListenerItIsOver", async () => {
  const seen: boolean[] = [];
  client.subscribeToSlowRequests((slow) => seen.push(slow));
  let answer: (r: unknown) => void = () => {};
  globalThis.fetch = (() =>
    new Promise((resolve) => {
      answer = resolve;
    })) as unknown as typeof fetch;
  const done = client.request("/jobs");
  await jest.advanceTimersByTimeAsync(6_000);
  answer({ ok: true, status: 200, text: async () => "{}" });
  await done;
  expect(seen).toEqual([true, false]);
});

test("jsonRequest_slowThenTimedOut_tellsListenerItIsOver", async () => {
  const seen: boolean[] = [];
  client.subscribeToSlowRequests((slow) => seen.push(slow));
  track(client.request("/jobs"));
  await jest.advanceTimersByTimeAsync(60_000);
  expect(seen).toEqual([true, false]);
});

test("jsonRequest_answeredQuickly_listenerNeverTold", async () => {
  const seen: boolean[] = [];
  client.subscribeToSlowRequests((slow) => seen.push(slow));
  globalThis.fetch = (async () => ({ ok: true, status: 200, text: async () => "{}" })) as unknown as typeof fetch;
  await client.request("/jobs");
  await jest.advanceTimersByTimeAsync(10_000);
  expect(seen).toEqual([]);
});

test("upload_slow_listenerNeverTold", async () => {
  const seen: boolean[] = [];
  client.subscribeToSlowRequests((slow) => seen.push(slow));
  track(client.request("/cvs", { method: "POST", body: new FormData() }));
  await jest.advanceTimersByTimeAsync(20_000);
  expect(seen).toEqual([]);
});

test("upload_stillRunningAt60s_notAborted", async () => {
  const state = track(client.request("/cvs", { method: "POST", body: new FormData() }));
  await jest.advanceTimersByTimeAsync(60_000);
  expect(xhrAborted).toBe(false);
  expect(state.error).toBeUndefined();
});

test("upload_noAnswer_abortsAfter90s", async () => {
  const state = track(client.request("/cvs", { method: "POST", body: new FormData() }));
  await jest.advanceTimersByTimeAsync(90_000);
  expect(xhrAborted).toBe(true);
  expect(state.error).toMatchObject({ status: 0 });
});

test("upload_stillSendingAfter90s_notAborted_thenAbortsAfter90sSilence", async () => {
  const state = track(client.request("/cvs", { method: "POST", body: new FormData() }));
  await jest.advanceTimersByTimeAsync(60_000);
  lastXhr.upload.onprogress?.();
  await jest.advanceTimersByTimeAsync(60_000);
  expect(xhrAborted).toBe(false);
  await jest.advanceTimersByTimeAsync(30_000);
  expect(xhrAborted).toBe(true);
  expect(state.error).toMatchObject({ status: 0 });
});

test("status503_noBody_message", async () => {
  globalThis.fetch = (async () => ({ ok: false, status: 503, text: async () => "" })) as unknown as typeof fetch;
  await expect(client.request("/jobs")).rejects.toMatchObject({
    status: 503,
    message: "The server is unavailable. Try again.",
  });
});
