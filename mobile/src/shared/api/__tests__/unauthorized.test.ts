type ClientModule = typeof import("@/shared/api/client");

let client: ClientModule;
const realFetch = globalThis.fetch;

beforeEach(() => {
  process.env.EXPO_PUBLIC_USE_MOCKS = "false";
  process.env.EXPO_PUBLIC_API_URL = "http://x";
  globalThis.fetch = (async () => ({ ok: false, status: 401, text: async () => "" })) as unknown as typeof fetch;
  jest.isolateModules(() => {
    client = require("@/shared/api/client");
  });
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("signedInRequest_401_signsOut", async () => {
  const signOut = jest.fn();
  client.setUnauthorizedHandler(signOut);
  client.setToken("real-token");
  await expect(client.request("/jobs")).rejects.toMatchObject({ status: 401 });
  expect(signOut).toHaveBeenCalledTimes(1);
});

test("signInRequest_401_doesNotSignOut", async () => {
  const signOut = jest.fn();
  client.setUnauthorizedHandler(signOut);
  await expect(client.request("/auth/login", { method: "POST", body: {}, auth: false })).rejects.toMatchObject({
    status: 401,
  });
  expect(signOut).not.toHaveBeenCalled();
});
