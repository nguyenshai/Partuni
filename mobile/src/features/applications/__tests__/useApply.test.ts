import { act, renderHook, waitFor } from "@testing-library/react-native";
import { apply } from "@/features/applications/api";
import { useApply } from "@/features/applications/hooks/useApply";
import { listCvs } from "@/features/cvs/api";
import { getJob } from "@/features/jobs/api";
import { getProfile } from "@/features/profile/api";
import { ApiError } from "@/shared/api/client";
import { routeParams, router } from "@/__tests__/helpers/router";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/features/applications/api", () => ({ apply: jest.fn() }));
jest.mock("@/features/cvs/api", () => ({ listCvs: jest.fn() }));
jest.mock("@/features/jobs/api", () => ({ getJob: jest.fn() }));
jest.mock("@/features/profile/api", () => ({ getProfile: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  routeParams.current = { id: "j1" };
  jest.mocked(getJob).mockResolvedValue({ id: "j1" } as never);
  jest.mocked(listCvs).mockResolvedValue([{ id: "c1" }] as never);
  jest.mocked(getProfile).mockResolvedValue({} as never);
});

async function form() {
  const view = await renderHook(() => useApply());
  await waitFor(() => expect(view.result.current.loaded.data).toBeTruthy());
  return view.result;
}

async function reviewed() {
  const hook = await form();
  await act(async () => hook.current.setCvId("c1"));
  await act(async () => hook.current.review());
  return hook;
}

test("review_needsACv", async () => {
  const hook = await form();
  await act(async () => hook.current.review());
  expect(hook.current.errors.cvVersionId).toBe("Choose one PDF CV");
  expect(hook.current.step).toBe("prepare");
});

test("confirm_newApplicationShowsReceived", async () => {
  jest.mocked(apply).mockResolvedValue({ application: { applicationId: "a1" }, created: true } as never);
  const hook = await reviewed();
  await act(async () => hook.current.setCoverNote(" Hi "));
  await act(() => hook.current.confirm());
  expect(apply).toHaveBeenCalledWith("j1", { cvVersionId: "c1", coverNote: "Hi" });
  expect(hook.current.receivedId).toBe("a1");
});

test("confirm_alreadyAppliedOpensTheExistingOne", async () => {
  jest.mocked(apply).mockResolvedValue({ application: { applicationId: "a1" }, created: false } as never);
  const hook = await reviewed();
  await act(() => hook.current.confirm());
  expect(router.replace).toHaveBeenCalled();
});

test("confirm_removedCvDropsTheSelectionAndReloads", async () => {
  jest.mocked(apply).mockRejectedValue(new ApiError(404, "CV not found"));
  const hook = await reviewed();
  await act(() => hook.current.confirm());
  expect(hook.current.cvId).toBeNull();
  expect(hook.current.step).toBe("prepare");
  await waitFor(() => expect(listCvs).toHaveBeenCalledTimes(2));
});

test("confirm_closedJob", async () => {
  jest.mocked(apply).mockRejectedValue(new ApiError(409, "Job closed"));
  const hook = await reviewed();
  await act(() => hook.current.confirm());
  expect(hook.current.notOpen).toBe(true);
});
