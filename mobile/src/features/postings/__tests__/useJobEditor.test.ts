import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { closeJob, createJob, deleteJob, getMyJob, publishJob, reopenJob, updateJob } from "@/features/postings/api";
import { useJobEditor } from "@/features/postings/hooks/useJobEditor";
import { EMPTY, type Form } from "@/features/postings/jobForm";
import { ApiError } from "@/shared/api/client";
import { routeParams, router } from "@/__tests__/helpers/router";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/features/postings/api", () => ({
  getMyJob: jest.fn(), createJob: jest.fn(), updateJob: jest.fn(), publishJob: jest.fn(),
  closeJob: jest.fn(), reopenJob: jest.fn(), deleteJob: jest.fn(),
}));

const complete: Form = {
  ...EMPTY, title: "Barista", description: "Make coffee", skills: "service", city: "HCMC",
  employmentType: "PART_TIME", workArrangement: "ON_SITE", schedule: "Weekends", deadline: "2999-01-01",
};
const job = (state: string) =>
  ({ id: "j1", state, title: "Barista", skills: ["service"], deadline: null, salaryMin: null, salaryMax: null }) as never;
const pressLast = () => {
  const buttons = jest.mocked(Alert.alert).mock.calls[0][2]!;
  return act(async () => buttons[buttons.length - 1].onPress!());
};

async function editor(id?: string) {
  routeParams.current = id ? { id } : {};
  const view = await renderHook(() => useJobEditor());
  if (id) await waitFor(() => expect(view.result.current.loading).toBe(false));
  return view.result;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

test("publish_incompleteFormSendsNothing", async () => {
  const hook = await editor();
  await act(() => hook.current.publish());
  expect(hook.current.errors.title).toBe("Required to publish");
  expect(createJob).not.toHaveBeenCalled();
  expect(publishJob).not.toHaveBeenCalled();
});

test("publish_failureKeepsTheSavedDraftSoTheNextSaveUpdatesIt", async () => {
  jest.mocked(createJob).mockResolvedValue(job("DRAFT"));
  jest.mocked(publishJob).mockRejectedValue(new ApiError(400, "Complete your company profile"));
  jest.mocked(updateJob).mockResolvedValue(job("DRAFT"));
  const hook = await editor();
  await act(async () => hook.current.setForm(complete));
  await act(() => hook.current.publish());
  expect(hook.current.message).toBe("Complete your company profile");
  await act(() => hook.current.save());
  expect(createJob).toHaveBeenCalledTimes(1);
  expect(updateJob).toHaveBeenCalledWith("j1", expect.anything());
  expect(hook.current.success).toBe("Draft saved.");
});

test("publish_successPublishesTheNewJob", async () => {
  jest.mocked(createJob).mockResolvedValue(job("DRAFT"));
  jest.mocked(publishJob).mockResolvedValue(job("PUBLISHED"));
  const hook = await editor();
  await act(async () => hook.current.setForm(complete));
  await act(() => hook.current.publish());
  expect(publishJob).toHaveBeenCalledWith("j1");
  expect(hook.current.success).toBe("Job published. Students can now see it.");
});

test("save_noResponseWarnsAboutADuplicate", async () => {
  jest.mocked(createJob).mockRejectedValue(new ApiError(0, "No connection."));
  const hook = await editor();
  await act(() => hook.current.save());
  expect(hook.current.message).toContain("may already have been saved");
});

test("save_badNumberIsNotSent", async () => {
  const hook = await editor();
  await act(async () => hook.current.set("salaryMin")("abc"));
  await act(() => hook.current.save());
  expect(hook.current.errors.salaryMin).toBeTruthy();
  expect(createJob).not.toHaveBeenCalled();
});

test("load_failureIsShown", async () => {
  jest.mocked(getMyJob).mockRejectedValue(new ApiError(404, "Job not found"));
  const hook = await editor("j1");
  expect(hook.current.loadError).toBe("Job not found");
});

test("reopen_rejectsABadDateThenReportsTheServerFieldError", async () => {
  jest.mocked(getMyJob).mockResolvedValue(job("CLOSED"));
  jest.mocked(reopenJob).mockRejectedValue(new ApiError(400, "Invalid", { deadline: "Must be in the future" }));
  const hook = await editor("j1");
  await act(() => hook.current.reopen());
  expect(hook.current.errors.reopenDeadline).toContain("YYYY-MM-DD");
  expect(reopenJob).not.toHaveBeenCalled();
  await act(async () => hook.current.setReopenDeadline("2999-01-01"));
  await act(() => hook.current.reopen());
  expect(hook.current.errors).toEqual({ reopenDeadline: "Must be in the future" });
});

test("close_asksFirstThenCloses", async () => {
  jest.mocked(getMyJob).mockResolvedValue(job("PUBLISHED"));
  jest.mocked(closeJob).mockResolvedValue(job("CLOSED"));
  const hook = await editor("j1");
  await act(async () => hook.current.confirmClose());
  expect(closeJob).not.toHaveBeenCalled();
  await pressLast();
  expect(closeJob).toHaveBeenCalledWith("j1");
  expect(hook.current.success).toBe("Job closed.");
});

test("delete_goesBackOnSuccessAndStaysOnFailure", async () => {
  jest.mocked(getMyJob).mockResolvedValue(job("DRAFT"));
  jest.mocked(deleteJob).mockRejectedValueOnce(new ApiError(409, "Not a draft")).mockResolvedValue(undefined as never);
  const hook = await editor("j1");
  await act(async () => hook.current.confirmDelete());
  await pressLast();
  expect(hook.current.message).toBe("Not a draft");
  expect(router.back).not.toHaveBeenCalled();
  await pressLast();
  expect(router.back).toHaveBeenCalled();
});
