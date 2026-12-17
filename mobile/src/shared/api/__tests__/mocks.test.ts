import type { ApplicantSummary, RecruiterApplicationDetail } from "@/features/applicants/types";
import type { ApplicationListItem, StudentApplicationDetail } from "@/features/applications/types";
import type { StudentProfile } from "@/shared/types/api";
import type { UserDetail, UserSummary } from "@/features/admin/types";
import type { LoginResponse } from "@/features/auth/types";

type ClientModule = typeof import("@/shared/api/client");

const ADMIN_ID = "00000000-0000-4000-8000-000000000101";
const ACCEPTED_APP = "00000000-0000-4000-8000-000000000501";
const PENDING_APP = "92caee99-8cf0-51e7-b234-912c931312a7";
const STUDENT_ID = "444bf9ef-21f7-5cdc-a19f-9631d7124984";
const RECRUITER_ID = "ef8f9a19-d013-59c7-b89e-127377f4170d";
const EXPIRED_JOB = "4d0818b5-24e0-5689-aff2-54a3da406f28";

let client: ClientModule;

/** Loads a fresh client with the fake-data switch on, so every test starts from the seed state. */
function loadClient(env: { mocks: boolean } = { mocks: true }): ClientModule {
  process.env.EXPO_PUBLIC_USE_MOCKS = env.mocks ? "true" : "false";
  process.env.EXPO_PUBLIC_API_URL = "";
  let loaded!: ClientModule;
  jest.isolateModules(() => {
    loaded = require("@/shared/api/client");
    // The client loads ./mocks lazily on its first request. Do that now, inside the isolated
    // registry, so both modules share one ApiError class.
    loaded.request("/__warm-up", { auth: false }).catch(() => undefined);
  });
  return loaded;
}

async function signIn(email: string, password: string): Promise<LoginResponse> {
  const { data } = await client.requestWithStatus<LoginResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  client.setToken(data.token);
  return data;
}

const asStudent = () => signIn("student@partuni.test", "PartUniStudent!2026");
const asRecruiter = () => signIn("recruiter@partuni.test", "PartUniRecruiter!2026");
const asAdmin = () => signIn("admin@partuni.test", "PartUniAdmin!2026");

async function statusOf(promise: Promise<unknown>): Promise<number | string> {
  try {
    await promise;
    return "resolved";
  } catch (e) {
    return e instanceof client.ApiError ? e.status : "other";
  }
}

beforeEach(() => {
  client = loadClient();
});

test("login_admin_returnsAdministratorRole", async () => {
  const res = await signIn("admin@partuni.test", "PartUniAdmin!2026");
  expect(res.role).toBe("ADMINISTRATOR");
  expect(res.userId).toBe(ADMIN_ID);
  expect(res.token).toBe("mock-token-" + ADMIN_ID);
});

test("login_studentAndRecruiter_returnSeedIds", async () => {
  expect(await signIn("student@partuni.test", "PartUniStudent!2026")).toMatchObject({
    role: "STUDENT",
    userId: STUDENT_ID,
  });
  expect(await signIn("recruiter@partuni.test", "PartUniRecruiter!2026")).toMatchObject({
    role: "RECRUITER",
    userId: RECRUITER_ID,
  });
});

test("login_wrongPasswordOrUnknownEmail_401", async () => {
  expect(await statusOf(signIn("student@partuni.test", "nope"))).toBe(401);
  expect(await statusOf(signIn("nobody@partuni.test", "PartUniStudent!2026"))).toBe(401);
});

test("login_suspendedAccounts_403", async () => {
  const promise = signIn("suspended@partuni.test", "PartUniStudent!2026");
  await expect(promise).rejects.toMatchObject({ status: 403, message: "This account is suspended" });
  expect(await statusOf(signIn("recruiter-suspended@partuni.test", "PartUniRecruiter!2026"))).toBe(403);
});

test("listApplications_asStudent_includesAcceptedOpenItem", async () => {
  await asStudent();
  const { status, data } = await client.requestWithStatus<ApplicationListItem[]>("/applications");
  expect(status).toBe(200);
  expect(data).toHaveLength(5);
  expect(data.find((a) => a.status === "ACCEPTED" && a.jobAvailability === "OPEN")).toBeDefined();
  const dates = data.map((a) => a.submittedAt);
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("listApplications_statusFilter_filters", async () => {
  await asStudent();
  const data = await client.request<ApplicationListItem[]>("/applications", { query: { status: "REJECTED" } });
  expect(data.map((a) => a.status)).toEqual(["REJECTED"]);
});

test("getApplication_ownAndOthers", async () => {
  await asStudent();
  const own = await client.request<StudentApplicationDetail>(`/applications/${ACCEPTED_APP}`);
  expect(own.status).toBe("ACCEPTED");
  expect(own.history).toHaveLength(2);
  expect(own.history[1].message).not.toBeNull();
  // 503 belongs to student2@
  expect(await statusOf(client.request("/applications/00000000-0000-4000-8000-000000000503"))).toBe(404);
});

test("profile_getThenInvalidPutThenValidPut", async () => {
  await asStudent();
  const profile = await client.request<StudentProfile>("/profile");
  expect(profile.complete).toBe(true);
  expect(profile.fullName).toBe("Trần Thị Lan");

  const bad = client.request("/profile", { method: "PUT", body: { ...profile, fullName: " ", contactEmail: "x" } });
  await expect(bad).rejects.toMatchObject({
    status: 400,
    fields: { fullName: "Required", contactEmail: "Invalid email" },
  });

  const saved = await client.request<StudentProfile>("/profile", {
    method: "PUT",
    body: { ...profile, fullName: "Lan T.", portfolioLinks: [] },
  });
  expect(saved.fullName).toBe("Lan T.");
  expect(saved.portfolioLinks).toEqual([]);
  expect((await client.request<StudentProfile>("/profile")).fullName).toBe("Lan T.");
});

test("recruiterJobs_listOwnJobs", async () => {
  await asRecruiter();
  const jobs = await client.request<{ id: string; applicationCount: number }[]>("/recruiter/jobs");
  expect(jobs.find((j) => j.id === EXPIRED_JOB)?.applicationCount).toBe(2);
});

test("listApplicants_filtersByStatusAndHandlesUnknownJob", async () => {
  await asRecruiter();
  const job301 = "00000000-0000-4000-8000-000000000301";
  const all = await client.request<ApplicantSummary[]>(`/recruiter/jobs/${job301}/applications`);
  expect(all.map((a) => a.status)).toEqual(["PENDING", "ACCEPTED"]);
  const pending = await client.request<ApplicantSummary[]>(`/recruiter/jobs/${job301}/applications`, {
    query: { status: "PENDING" },
  });
  expect(pending.map((a) => a.applicantName)).toEqual(["Nguyễn Minh Khoa"]);
  const empty = await client.request<ApplicantSummary[]>("/recruiter/jobs/00000000-0000-4000-8000-000000000303/applications");
  expect(empty).toEqual([]);
  expect(await statusOf(client.request("/recruiter/jobs/unknown/applications"))).toBe(404);
  expect(
    await statusOf(client.request(`/recruiter/jobs/${job301}/applications`, { query: { status: "BOGUS" } })),
  ).toBe(400);
});

test("decision_alreadyAccepted_409", async () => {
  await asRecruiter();
  const promise = client.request(`/recruiter/applications/${ACCEPTED_APP}/decision`, {
    method: "POST",
    body: { decision: "REJECTED" },
  });
  await expect(promise).rejects.toMatchObject({ status: 409 });
});

test("decision_pending_acceptsOnceAndKeepsHistory", async () => {
  await asRecruiter();
  const path = `/recruiter/applications/${PENDING_APP}/decision`;
  const detail = await client.request<RecruiterApplicationDetail>(path, {
    method: "POST",
    body: { decision: "ACCEPTED", message: " Welcome " },
  });
  expect(detail.status).toBe("ACCEPTED");
  expect(detail.history).toHaveLength(2);
  expect(detail.history[1]).toMatchObject({ status: "ACCEPTED", message: "Welcome" });

  expect(await statusOf(client.request(path, { method: "POST", body: { decision: "REJECTED" } }))).toBe(409);

  // The change is visible to the student and in the applicant list.
  const reloaded = await client.request<RecruiterApplicationDetail>(`/recruiter/applications/${PENDING_APP}`);
  expect(reloaded.status).toBe("ACCEPTED");
  await asStudent();
  const mine = await client.request<StudentApplicationDetail>(`/applications/${PENDING_APP}`);
  expect(mine.status).toBe("ACCEPTED");
});

test("decision_checkOrder_404Then400Then409", async () => {
  await asRecruiter();
  const post = (id: string, body: unknown) =>
    client.request(`/recruiter/applications/${id}/decision`, { method: "POST", body });
  expect(await statusOf(post("nope", { decision: "BOGUS" }))).toBe(404);
  await expect(post(ACCEPTED_APP, { decision: "BOGUS" })).rejects.toMatchObject({
    status: 400,
    fields: { decision: "Must be ACCEPTED or REJECTED" },
  });
  await expect(post(PENDING_APP, { decision: "ACCEPTED", message: "x".repeat(501) })).rejects.toMatchObject({
    status: 400,
    fields: { message: "At most 500 characters" },
  });
  // Application 506 belongs to another recruiter's job: existence is not revealed.
  expect(await statusOf(post("00000000-0000-4000-8000-000000000506", { decision: "ACCEPTED" }))).toBe(404);
});

test("suspendOwnAdminAccount_400", async () => {
  await asAdmin();
  const promise = client.request(`/admin/users/${ADMIN_ID}/suspend`, { method: "POST", body: {} });
  await expect(promise).rejects.toMatchObject({ status: 400 });
});

test("suspendAndReactivate_defaultReasonsAndConflicts", async () => {
  await asAdmin();
  const lan = `/admin/users/${STUDENT_ID}`;
  const suspended = await client.request<UserDetail>(`${lan}/suspend`, { method: "POST", body: {} });
  expect(suspended.state).toBe("SUSPENDED");
  expect(suspended.stateHistory[0]).toMatchObject({
    fromState: "ACTIVE",
    toState: "SUSPENDED",
    reason: "Violated app policy",
    adminEmail: "admin@partuni.test",
  });
  expect(await statusOf(client.request(`${lan}/suspend`, { method: "POST", body: {} }))).toBe(409);

  const back = await client.request<UserDetail>(`${lan}/reactivate`, { method: "POST", body: { reason: " " } });
  expect(back.state).toBe("ACTIVE");
  expect(back.stateHistory).toHaveLength(2);
  expect(back.stateHistory[0].reason).toBe("Reactivated by an administrator");
  expect(await statusOf(client.request(`${lan}/reactivate`, { method: "POST", body: {} }))).toBe(409);
  expect(await statusOf(client.request("/admin/users/nope/suspend", { method: "POST", body: {} }))).toBe(404);
});

test("listUsers_filtersByQueryRoleAndState", async () => {
  await asAdmin();
  const all = await client.request<UserSummary[]>("/admin/users");
  expect(all).toHaveLength(6);
  const lan = await client.request<UserSummary[]>("/admin/users", { query: { query: "LAN", role: "STUDENT" } });
  expect(lan.map((u) => u.email)).toEqual(["student@partuni.test"]);
  const suspended = await client.request<UserSummary[]>("/admin/users", { query: { state: "SUSPENDED" } });
  expect(suspended.map((u) => u.email).sort()).toEqual(["recruiter-suspended@partuni.test", "suspended@partuni.test"]);
  expect(await statusOf(client.request("/admin/users", { query: { role: "BOGUS" } }))).toBe(400);
});

test("getUser_returnsStateHistoryNewestFirst", async () => {
  await asAdmin();
  const user = await client.request<UserDetail>("/admin/users/00000000-0000-4000-8000-000000000103");
  expect(user.displayName).toBe("Quán Cà Phê Mộc");
  expect(user.stateHistory).toHaveLength(1);
  expect(await statusOf(client.request("/admin/users/nope"))).toBe(404);
});

test("wrongRole_403", async () => {
  await asStudent();
  expect(await statusOf(client.request("/admin/users"))).toBe(403);
  expect(await statusOf(client.request("/recruiter/jobs"))).toBe(403);
});

test("resetMocks_restoresSeedState", async () => {
  const mocks: typeof import("@/shared/api/mocks") = (() => {
    let m!: typeof import("@/shared/api/mocks");
    jest.isolateModules(() => {
      process.env.EXPO_PUBLIC_USE_MOCKS = "true";
      m = require("@/shared/api/mocks");
    });
    return m;
  })();
  const res = mocks.mockRequest("POST", `/admin/users/${STUDENT_ID}/suspend`, {}, undefined, "mock-token-" + ADMIN_ID);
  expect(res?.status).toBe(200);
  mocks.resetMocks();
  const again = mocks.mockRequest("GET", `/admin/users/${STUDENT_ID}`, undefined, undefined, "mock-token-" + ADMIN_ID);
  expect((again?.data as UserDetail).state).toBe("ACTIVE");
});

test("unmockedPath_noToken_fallsThroughToRealRequest", async () => {
  await expect(client.request("/jobs")).rejects.toMatchObject({
    status: 0,
    message: expect.stringContaining("not configured"),
  });
});

test("unmockedPath_mockToken_failsWithoutCallingFetch", async () => {
  const fetchSpy = jest.fn();
  const original = globalThis.fetch;
  globalThis.fetch = fetchSpy as unknown as typeof fetch;
  try {
    await asStudent();
    const err = (await client.request("/jobs").catch((e: unknown) => e)) as InstanceType<typeof client.ApiError>;
    expect(err).toBeInstanceOf(client.ApiError);
    expect(err.status).toBe(0);
    expect(err.message).toBe("Not available in fake-data mode.");
    expect(fetchSpy).not.toHaveBeenCalled();
  } finally {
    globalThis.fetch = original;
  }
});

test("unmockedPath_realToken_fallsThroughToRealRequest", async () => {
  client.setToken("real-jwt");
  await expect(client.request("/jobs")).rejects.toMatchObject({
    status: 0,
    message: expect.stringContaining("not configured"),
  });
});

test("mocksOff_loginUsesRealPath", async () => {
  client = loadClient({ mocks: false });
  await expect(signIn("admin@partuni.test", "PartUniAdmin!2026")).rejects.toMatchObject({ status: 0 });
});
