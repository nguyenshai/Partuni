import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";
import { decide, getApplicant } from "@/features/applicants/api";
import { useApplicantDetails } from "@/features/applicants/hooks/useApplicantDetails";
import { ApiError } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";
import { routeParams } from "@/__tests__/helpers/router";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/shared/lib/pdf", () => ({ openPdf: jest.fn() }));
jest.mock("@/features/applicants/api", () => ({
  getApplicant: jest.fn(), decide: jest.fn(), applicantCvPath: (id: string) => `/a/${id}/cv`,
}));

async function details() {
  const view = await renderHook(() => useApplicantDetails());
  await waitFor(() => expect(view.result.current.a).toBeTruthy());
  return view.result;
}

beforeEach(() => {
  jest.clearAllMocks();
  routeParams.current = { id: "a1" };
  jest.mocked(getApplicant).mockResolvedValue({ status: "SUBMITTED" } as never);
});

test("send_showsTheNewStatus", async () => {
  jest.mocked(decide).mockResolvedValue({ status: "ACCEPTED" } as never);
  const hook = await details();
  await act(async () => hook.current.setMessage(" Welcome "));
  await act(() => hook.current.send("ACCEPTED"));
  expect(decide).toHaveBeenCalledWith("a1", { decision: "ACCEPTED", message: "Welcome" });
  expect(hook.current.a?.status).toBe("ACCEPTED");
  expect(hook.current.success).toBe("Application accepted.");
});

test("send_doubleTapSendsOnce", async () => {
  jest.mocked(decide).mockResolvedValue({ status: "REJECTED" } as never);
  const hook = await details();
  await act(async () => {
    await Promise.all([hook.current.send("REJECTED"), hook.current.send("REJECTED")]);
  });
  expect(decide).toHaveBeenCalledTimes(1);
});

test("send_alreadyDecidedReloads", async () => {
  jest.mocked(decide).mockRejectedValue(new ApiError(409, "Already decided"));
  const hook = await details();
  await act(() => hook.current.send("ACCEPTED"));
  expect(hook.current.error).toBe("Already decided");
  await waitFor(() => expect(getApplicant).toHaveBeenCalledTimes(2));
});

test("send_badMessageGoesBackToTheChooseStep", async () => {
  jest.mocked(decide).mockRejectedValue(new ApiError(400, "Invalid", { message: "Too long" }));
  const hook = await details();
  await act(() => hook.current.send("REJECTED"));
  expect(hook.current.step).toBe("choose");
  expect(hook.current.messageError).toBe("Too long");
});

test("openCv_showsTheError", async () => {
  jest.mocked(openPdf).mockRejectedValue(new Error("No PDF viewer"));
  const hook = await details();
  await act(() => hook.current.openCv("a1", "cv"));
  expect(hook.current.error).toBe("No PDF viewer");
});

test("openLink_refusesNonWebLinksAndReportsAFailure", async () => {
  const open = jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("none"));
  const hook = await details();
  await act(() => hook.current.openLink("javascript:alert(1)", true));
  expect(open).not.toHaveBeenCalled();
  expect(hook.current.linkError).toBeTruthy();
  await act(() => hook.current.openLink("tel:0900000000"));
  expect(open).toHaveBeenCalledWith("tel:0900000000");
  expect(hook.current.linkError).toBeTruthy();
});
