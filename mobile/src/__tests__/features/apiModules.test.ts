import * as admin from "@/features/admin/api";
import * as applications from "@/features/applications/api";
import * as company from "@/features/company/api";
import * as jobs from "@/features/jobs/api";
import * as postings from "@/features/postings/api";
import { request, requestWithStatus } from "@/shared/api/client";

jest.mock("@/shared/api/client", () => ({ request: jest.fn().mockResolvedValue({}), requestWithStatus: jest.fn() }));

const sent = () => jest.mocked(request).mock.calls.at(-1);

test.each<[string, () => unknown, string, object?]>([
  ["get user", () => admin.getUser("a/b"), "/admin/users/a%2Fb"],
  ["suspend", () => admin.suspendUser("1", " Spam "), "/admin/users/1/suspend", { method: "POST", body: { reason: "Spam" } }],
  ["reactivate", () => admin.reactivateUser("1", "  "), "/admin/users/1/reactivate", { method: "POST", body: {} }],
  ["admin job", () => admin.getAdminJob("1"), "/admin/jobs/1"],
  ["hide", () => admin.hideJob("1", "FRAUD", " x ", 2), "/admin/jobs/1/hide", { method: "POST", body: { category: "FRAUD", note: "x", version: 2 } }],
  ["hide without note", () => admin.hideJob("1", "FRAUD", "", 2), "/admin/jobs/1/hide", { method: "POST", body: { category: "FRAUD", version: 2 } }],
  ["restore", () => admin.restoreJob("1", " ok ", 3), "/admin/jobs/1/restore", { method: "POST", body: { reason: "ok", version: 3 } }],
  ["verification", () => admin.getVerification("1"), "/admin/verifications/1"],
  ["decide", () => admin.decideVerification("1", "VERIFIED", " ok ", 1), "/admin/verifications/1/decision", { method: "POST", body: { decision: "VERIFIED", note: "ok", version: 1 } }],
  ["my job", () => postings.getMyJob("1"), "/recruiter/jobs/1"],
  ["create", () => postings.createJob({} as never), "/recruiter/jobs", { method: "POST", body: {} }],
  ["update", () => postings.updateJob("1", {} as never), "/recruiter/jobs/1", { method: "PUT", body: {} }],
  ["publish", () => postings.publishJob("1"), "/recruiter/jobs/1/publish", { method: "POST" }],
  ["close", () => postings.closeJob("1"), "/recruiter/jobs/1/close", { method: "POST" }],
  ["reopen", () => postings.reopenJob("1", "d"), "/recruiter/jobs/1/reopen", { method: "POST", body: { deadline: "d" } }],
  ["delete", () => postings.deleteJob("1"), "/recruiter/jobs/1", { method: "DELETE" }],
  ["company", () => company.getCompany(), "/recruiter/company"],
  ["save company", () => company.saveCompany({} as never), "/recruiter/company", { method: "PUT", body: {} }],
  ["request verification", () => company.requestVerification({} as never), "/recruiter/company/verification", { method: "POST", body: {} }],
  ["job", () => jobs.getJob("1"), "/jobs/1"],
  ["application", () => applications.getApplication("1"), "/applications/1"],
])("%s", async (_name, call, path, options = undefined) => {
  await call();
  expect(sent()).toEqual(options ? [path, options] : [path]);
});

test("list calls pass their filters as the query", async () => {
  await admin.listUsers({ query: "a" });
  expect(sent()?.[1]).toEqual({ query: { query: "a", role: undefined, state: undefined } });
  await admin.listAdminJobs({});
  await admin.listVerifications("PENDING");
  await postings.listMyJobs("DRAFT");
  await applications.listApplications("PENDING");
  expect(sent()).toEqual(["/applications", { query: { status: "PENDING" } }]);
  await jobs.searchJobs({ keyword: "k" }, 1);
  expect(sent()?.[1]).toMatchObject({ query: { keyword: "k", page: 1, size: expect.any(Number) } });
});

test("apply reports whether an application was created", async () => {
  jest.mocked(requestWithStatus).mockResolvedValueOnce({ status: 201, data: {} });
  expect((await applications.apply("1", {} as never)).created).toBe(true);
  jest.mocked(requestWithStatus).mockResolvedValueOnce({ status: 200, data: {} });
  expect((await applications.apply("1", {} as never)).created).toBe(false);
  expect(applications.submittedCvPath("a b")).toBe("/applications/a%20b/cv");
});
