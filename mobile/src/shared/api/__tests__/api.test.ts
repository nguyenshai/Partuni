import { request } from "@/shared/api/client";
import { cvDownloadPath, renameCv } from "@/features/cvs/api";
import { getProfile, saveProfile } from "@/features/profile/api";
import { listApplications, submittedCvPath } from "@/features/applications/api";
import { applicantCvPath, decide, getApplicant, listApplicants } from "@/features/applicants/api";
import { getUser, listUsers, reactivateUser, suspendUser } from "@/features/admin/api";
import type { StudentProfileInput } from "@/shared/types/api";

jest.mock("@/shared/api/client");
const mockRequest = request as jest.MockedFunction<typeof request>;

beforeEach(() => {
  mockRequest.mockReset();
  mockRequest.mockResolvedValue(undefined);
});

test("listApplicants_encodesJobIdAndSendsStatus", async () => {
  await listApplicants("j 1", "PENDING");
  expect(mockRequest).toHaveBeenCalledWith("/recruiter/jobs/j%201/applications", { query: { status: "PENDING" } });
});

test("decide_postsDecisionAndMessage", async () => {
  await decide("a1", { decision: "REJECTED", message: "x" });
  expect(mockRequest).toHaveBeenCalledWith("/recruiter/applications/a1/decision", {
    method: "POST",
    body: { decision: "REJECTED", message: "x" },
  });
});

test("getApplicant_getsById", async () => {
  await getApplicant("a1");
  expect(mockRequest).toHaveBeenCalledWith("/recruiter/applications/a1");
});

test("suspendUser_blankReason_sendsEmptyBody", async () => {
  await suspendUser("u1", "  ");
  expect(mockRequest).toHaveBeenCalledWith("/admin/users/u1/suspend", { method: "POST", body: {} });
});

test("suspendUser_reason_isTrimmed", async () => {
  await suspendUser("u1", " spam ");
  expect(mockRequest).toHaveBeenCalledWith("/admin/users/u1/suspend", { method: "POST", body: { reason: "spam" } });
});

test("reactivateUser_noReason_sendsEmptyBody", async () => {
  await reactivateUser("u1");
  expect(mockRequest).toHaveBeenCalledWith("/admin/users/u1/reactivate", { method: "POST", body: {} });
});

test("listUsers_sendsQueryObject", async () => {
  await listUsers({ query: "lan", role: "STUDENT" });
  expect(mockRequest).toHaveBeenCalledWith("/admin/users", {
    query: { query: "lan", role: "STUDENT", state: undefined },
  });
});

test("getUser_getsById", async () => {
  await getUser("u1");
  expect(mockRequest).toHaveBeenCalledWith("/admin/users/u1");
});

test("saveProfile_putsProfile", async () => {
  const body: StudentProfileInput = {
    fullName: "A",
    contactEmail: "a@b.co",
    phone: null,
    education: null,
    skills: null,
    experience: null,
    availability: null,
    portfolioLinks: [],
  };
  await saveProfile(body);
  expect(mockRequest).toHaveBeenCalledWith("/profile", { method: "PUT", body });
});

test("getProfile_getsProfile", async () => {
  await getProfile();
  expect(mockRequest).toHaveBeenCalledWith("/profile");
});

test("listApplications_sendsStatusQuery", async () => {
  await listApplications("ACCEPTED");
  expect(mockRequest).toHaveBeenCalledWith("/applications", { query: { status: "ACCEPTED" } });
});

test("cvPaths_areBuiltFromIds", () => {
  expect(submittedCvPath("a1")).toBe("/applications/a1/cv");
  expect(applicantCvPath("a1")).toBe("/recruiter/applications/a1/cv");
});

test("cvDownloadPath_encodesTheId", () => {
  expect(cvDownloadPath("a/b")).toBe("/cvs/a%2Fb/download");
});

test("renameCv_patchesTheName", async () => {
  await renameCv("c 1", "New");
  expect(mockRequest).toHaveBeenCalledWith("/cvs/c%201", { method: "PATCH", body: { displayName: "New" } });
});
