describe("HTTP transport", () => {
  const originalUrl = process.env.EXPO_PUBLIC_API_URL;
  const originalMocks = process.env.EXPO_PUBLIC_USE_MOCKS;
  const originalFetch = globalThis.fetch;
  let fetchMock: jest.Mock;
  let client: typeof import("../client");

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = "http://localhost:8080/";
    process.env.EXPO_PUBLIC_USE_MOCKS = "false";
    jest.resetModules();
    client = require("../client");
    fetchMock = jest.fn();
    globalThis.fetch = fetchMock;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = originalUrl;
    if (originalMocks === undefined) delete process.env.EXPO_PUBLIC_USE_MOCKS;
    else process.env.EXPO_PUBLIC_USE_MOCKS = originalMocks;
  });

  function reply(status: number, body: unknown) {
    fetchMock.mockResolvedValueOnce({
      ok: status >= 200 && status < 300,
      status,
      text: async () => typeof body === "string" ? body : JSON.stringify(body),
    });
  }

  test("serializes public sign-in without forwarding a bearer token", async () => {
    client.setToken("old-token");
    const body = { email: "a@partuni.test", password: "PartUni!2026" };
    const response = { token: "new-token", role: "STUDENT", userId: "s1" };
    reply(200, response);
    const { login } = require("@/features/auth/api") as typeof import("@/features/auth/api");
    await expect(login(body)).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8080/auth/login", expect.objectContaining({
      method: "POST",
      body: JSON.stringify(body),
      headers: { Accept: "application/json", "Content-Type": "application/json" },
    }));
  });

  test("serializes registration and accepts a bodyless response", async () => {
    const body = { email: "a@partuni.test", password: "PartUni!2026", role: "STUDENT", fullName: "Student" } as const;
    reply(201, "");
    const { register } = require("@/features/auth/api") as typeof import("@/features/auth/api");
    await expect(register(body)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8080/auth/register", expect.objectContaining({
      method: "POST", body: JSON.stringify(body),
    }));
  });

  test("encodes search parameters and keeps a zero salary boundary", async () => {
    client.setToken("session-token");
    reply(200, []);
    const { searchJobs } = require("@/features/jobs/api") as typeof import("@/features/jobs/api");
    await expect(searchJobs({ keyword: "QA & Java", city: "", salaryMin: 0 })).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8080/jobs?keyword=QA%20%26%20Java&salaryMin=0",
      expect.objectContaining({ headers: { Accept: "application/json", Authorization: "Bearer session-token" } }));
  });

  test.each([
    [400, "Invalid data."],
    [401, "Your session has expired. Please sign in again."],
    [403, "You are not allowed to do this."],
    [404, "Not found."],
    [409, "This action is not allowed right now."],
    [502, "The server is unavailable. Try again."],
    [500, "Server error. Please try again."],
    [429, "Request failed (429)."],
  ])("maps HTTP status %s when the server sends an unreadable error body", async (status, message) => {
    reply(status, "not JSON");
    const onUnauthorized = jest.fn();
    client.setUnauthorizedHandler(onUnauthorized);
    await expect(client.request("/jobs")).rejects.toMatchObject({ status, message });
    expect(onUnauthorized).toHaveBeenCalledTimes(status === 401 ? 1 : 0);
  });

  test("propagates field errors without clearing a public sign-in session", async () => {
    reply(401, { message: "Denied", fields: { password: "Incorrect" } });
    const onUnauthorized = jest.fn();
    client.setUnauthorizedHandler(onUnauthorized);
    await expect(client.request("/auth/login", { auth: false })).rejects.toMatchObject({
      status: 401, message: "Denied", fields: { password: "Incorrect" },
    });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  test("turns a failed fetch into a transport error", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    await expect(client.request("/jobs")).rejects.toMatchObject({ status: 0 });
  });

  test.each([200, 201])("interprets an apply response with status %s", async (status) => {
    const application = { applicationId: "a1", jobId: "j 1", status: "PENDING" };
    reply(status, application);
    const { apply } = require("@/features/applications/api") as typeof import("@/features/applications/api");
    await expect(apply("j 1", { cvVersionId: "c1" })).resolves.toEqual({
      application, created: status === 201,
    });
    expect(fetchMock).toHaveBeenCalledWith("http://localhost:8080/jobs/j%201/applications",
      expect.objectContaining({ method: "POST", body: '{"cvVersionId":"c1"}' }));
  });

  test("loads and archives a CV by its encoded identifier", async () => {
    const { listCvs, deleteCv } = require("@/features/cvs/api") as typeof import("@/features/cvs/api");
    reply(200, [{ id: "cv 1" }]);
    reply(204, "");
    await expect(listCvs()).resolves.toEqual([{ id: "cv 1" }]);
    await expect(deleteCv("cv 1")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenLastCalledWith("http://localhost:8080/cvs/cv%201",
      expect.objectContaining({ method: "DELETE" }));
  });

  test("form upload uses XHR and lets the platform set the multipart boundary", async () => {
    const xhr = {
      open: jest.fn(), setRequestHeader: jest.fn(), abort: jest.fn(),
      status: 201, responseText: '{"id":"cv1"}', onload: () => {},
      send: jest.fn(),
    };
    xhr.send.mockImplementation(() => xhr.onload());
    const originalXhr = globalThis.XMLHttpRequest;
    globalThis.XMLHttpRequest = jest.fn(() => xhr) as unknown as typeof XMLHttpRequest;
    try {
      const { uploadCv } = require("@/features/cvs/api") as typeof import("@/features/cvs/api");
      await expect(uploadCv({ uri: "file:///cv.pdf", name: "cv.pdf" }, " CV ")).resolves.toEqual({ id: "cv1" });
      expect(xhr.open).toHaveBeenCalledWith("POST", "http://localhost:8080/cvs");
      expect(xhr.setRequestHeader).not.toHaveBeenCalledWith("Content-Type", expect.anything());
      expect(xhr.send).toHaveBeenCalledWith(expect.any(FormData));
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      globalThis.XMLHttpRequest = originalXhr;
    }
  });
});
