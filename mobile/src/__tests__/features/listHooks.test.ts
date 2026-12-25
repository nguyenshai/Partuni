import { act, renderHook, waitFor } from "@testing-library/react-native";

import { useAdminJobList } from "@/features/admin/hooks/useAdminJobList";
import { useUserList } from "@/features/admin/hooks/useUserList";
import { useVerificationList } from "@/features/admin/hooks/useVerificationList";
import * as admin from "@/features/admin/api";
import * as applicants from "@/features/applicants/api";
import { useApplicantsList } from "@/features/applicants/hooks/useApplicantsList";
import * as applications from "@/features/applications/api";
import { useApplicationDetails } from "@/features/applications/hooks/useApplicationDetails";
import { useApplicationsList } from "@/features/applications/hooks/useApplicationsList";
import * as jobs from "@/features/jobs/api";
import { useJobDetails } from "@/features/jobs/hooks/useJobDetails";
import * as postings from "@/features/postings/api";
import { useMyPostings } from "@/features/postings/hooks/useMyPostings";
import { ApiError } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";
import { routeParams } from "../helpers/router";

jest.mock("expo-router", () => require("../helpers/router"));
jest.mock("@/features/admin/api");
jest.mock("@/features/applicants/api");
jest.mock("@/features/applications/api");
jest.mock("@/features/jobs/api");
jest.mock("@/features/postings/api");
jest.mock("@/shared/lib/pdf", () => ({ openPdf: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  routeParams.current = { id: "x1", jobId: "j1" };
});

test("user list searches only on request and drops the ALL filters", async () => {
  jest.mocked(admin.listUsers).mockResolvedValue([]);
  const { result } = await renderHook(() => useUserList());
  await act(async () => result.current.setText(" an "));
  expect(admin.listUsers).toHaveBeenCalledTimes(1);
  await act(async () => result.current.search());
  await act(async () => result.current.chooseRole("STUDENT"));
  await act(async () => result.current.chooseState("ACTIVE"));
  await waitFor(() => expect(admin.listUsers).toHaveBeenLastCalledWith({ query: "an", role: "STUDENT", state: "ACTIVE" }));
});

test("admin job list applies the keyword and visibility", async () => {
  jest.mocked(admin.listAdminJobs).mockResolvedValue([]);
  const { result } = await renderHook(() => useAdminJobList());
  await act(async () => result.current.setText(" tea "));
  await act(async () => result.current.search());
  await act(async () => result.current.chooseVisibility("HIDDEN"));
  await waitFor(() => expect(admin.listAdminJobs).toHaveBeenLastCalledWith({ keyword: "tea", visibility: "HIDDEN" }));
});

test("verification list starts on Pending and can show all", async () => {
  jest.mocked(admin.listVerifications).mockResolvedValue([]);
  const { result } = await renderHook(() => useVerificationList());
  await waitFor(() => expect(admin.listVerifications).toHaveBeenLastCalledWith("PENDING"));
  await act(async () => result.current.choose("ALL"));
  await waitFor(() => expect(admin.listVerifications).toHaveBeenLastCalledWith(undefined));
});

test("applications list filters by status", async () => {
  jest.mocked(applications.listApplications).mockResolvedValue([]);
  const { result } = await renderHook(() => useApplicationsList());
  await act(async () => result.current.choose("ACCEPTED"));
  await waitFor(() => expect(applications.listApplications).toHaveBeenLastCalledWith("ACCEPTED"));
});

test("applicants list filters, and hides retry on 403", async () => {
  jest.mocked(applicants.listApplicants).mockRejectedValue(new ApiError(403, "Not yours"));
  const { result } = await renderHook(() => useApplicantsList());
  await waitFor(() => expect(result.current.forbidden).toBe(true));
  jest.mocked(applicants.listApplicants).mockResolvedValue([]);
  await act(async () => result.current.choose("PENDING"));
  await waitFor(() => expect(applicants.listApplicants).toHaveBeenLastCalledWith("j1", "PENDING", 0));
  await waitFor(() => expect(result.current.forbidden).toBe(false));
});

test("application details opens the CV once and reports a failure", async () => {
  jest.mocked(applications.getApplication).mockResolvedValue({} as never);
  jest.mocked(applications.submittedCvPath).mockReturnValue("/applications/x1/cv");
  jest.mocked(openPdf).mockRejectedValue(new ApiError(404, "Missing"));
  const { result } = await renderHook(() => useApplicationDetails());
  await act(async () => {
    const first = result.current.openCv("x1", "CV");
    await result.current.openCv("x1", "CV");
    await first;
  });
  expect(openPdf).toHaveBeenCalledTimes(1);
  expect(result.current.cvError).toBe("Missing");
});

test("job details and my postings load by their ids", async () => {
  jest.mocked(jobs.getJob).mockResolvedValue({ id: "x1" } as never);
  jest.mocked(postings.listMyJobs).mockResolvedValue([]);
  const detail = await renderHook(() => useJobDetails());
  const mine = await renderHook(() => useMyPostings());
  await waitFor(() => expect(detail.result.current.job.data).toEqual({ id: "x1" }));
  await waitFor(() => expect(mine.result.current.jobs.data).toEqual([]));
  expect(jobs.getJob).toHaveBeenCalledWith("x1");
});
