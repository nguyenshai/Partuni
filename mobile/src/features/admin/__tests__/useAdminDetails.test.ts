import { act, renderHook, waitFor } from "@testing-library/react-native";
import { decideVerification, getAdminJob, getUser, getVerification, hideJob, reactivateUser, restoreJob, suspendUser } from "@/features/admin/api";
import { useJobModeration } from "@/features/admin/hooks/useJobModeration";
import { useUserDetails } from "@/features/admin/hooks/useUserDetails";
import { useVerificationDetails } from "@/features/admin/hooks/useVerificationDetails";
import { ApiError } from "@/shared/api/client";
import { routeParams } from "@/__tests__/helpers/router";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/features/auth/context/AuthContext", () => ({ useAuth: () => ({ session: { userId: "admin" } }) }));
jest.mock("@/features/admin/api", () => ({
  getAdminJob: jest.fn(), hideJob: jest.fn(), restoreJob: jest.fn(), getVerification: jest.fn(),
  decideVerification: jest.fn(), getUser: jest.fn(), suspendUser: jest.fn(), reactivateUser: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  routeParams.current = { id: "x1" };
});

describe("useJobModeration", () => {
  async function open(visibility: string) {
    jest.mocked(getAdminJob).mockResolvedValue({ id: "x1", visibility, version: 3 } as never);
    const view = await renderHook(() => useJobModeration());
    await waitFor(() => expect(view.result.current.j).toBeTruthy());
    return view.result;
  }

  test("hide_needsACategoryThenHides", async () => {
    jest.mocked(hideJob).mockResolvedValue({ id: "x1", visibility: "HIDDEN", version: 4 } as never);
    const hook = await open("VISIBLE");
    await act(async () => hook.current.openSheet());
    await act(() => hook.current.send());
    expect(hook.current.fieldError).toBe("Choose a reason category");
    expect(hideJob).not.toHaveBeenCalled();
    await act(async () => hook.current.setCategory("FRAUD"));
    await act(() => hook.current.send());
    expect(hideJob).toHaveBeenCalledWith("x1", "FRAUD", "", 3);
    expect(hook.current.success).toBe("Job hidden from students.");
  });

  test("restore_staleVersionReloads", async () => {
    jest.mocked(restoreJob).mockRejectedValue(new ApiError(409, "Stale"));
    const hook = await open("HIDDEN");
    await act(async () => hook.current.setReason("Checked"));
    await act(() => hook.current.send());
    expect(hook.current.error).toContain("changed since you opened it");
    await waitFor(() => expect(getAdminJob).toHaveBeenCalledTimes(2));
  });

  test("restore_otherErrorIsShown", async () => {
    jest.mocked(restoreJob).mockRejectedValue(new ApiError(500, "Server error"));
    const hook = await open("HIDDEN");
    await act(async () => hook.current.setReason("Checked"));
    await act(() => hook.current.send());
    expect(hook.current.error).toBe("Server error");
  });
});

describe("useVerificationDetails", () => {
  async function open() {
    jest.mocked(getVerification).mockResolvedValue({ id: "x1", version: 1 } as never);
    const view = await renderHook(() => useVerificationDetails());
    await waitFor(() => expect(view.result.current.r).toBeTruthy());
    return view.result;
  }

  test("decision_needsANoteThenVerifies", async () => {
    jest.mocked(decideVerification).mockResolvedValue({ id: "x1", version: 2 } as never);
    const hook = await open();
    await act(async () => hook.current.open("VERIFIED"));
    await act(() => hook.current.send());
    expect(hook.current.noteMessage).toBe("Write a short review note");
    await act(async () => hook.current.setNote("Matches"));
    await act(() => hook.current.send());
    expect(decideVerification).toHaveBeenCalledWith("x1", "VERIFIED", "Matches", 1);
    expect(hook.current.success).toBe("Company verified.");
  });

  test.each([
    [409, "This request changed since you opened it. Review it again before deciding."],
    [500, "Failed"],
  ])("decision_error%s", async (status, message) => {
    jest.mocked(decideVerification).mockRejectedValue(new ApiError(status, "Failed"));
    const hook = await open();
    await act(async () => hook.current.open("REJECTED"));
    await act(async () => hook.current.setNote("No"));
    await act(() => hook.current.send());
    expect(hook.current.error).toBe(message);
    expect(hook.current.sheet).toBeNull();
  });
});

describe("useUserDetails", () => {
  async function open() {
    jest.mocked(getUser).mockResolvedValue({ status: "ACTIVE" } as never);
    const view = await renderHook(() => useUserDetails());
    await waitFor(() => expect(view.result.current.u).toBeTruthy());
    return view.result;
  }

  test("suspendThenReactivate", async () => {
    jest.mocked(suspendUser).mockResolvedValue({ status: "SUSPENDED" } as never);
    jest.mocked(reactivateUser).mockResolvedValue({ status: "ACTIVE" } as never);
    const hook = await open();
    await act(async () => hook.current.setReason("Spam"));
    await act(() => hook.current.send(true));
    expect(suspendUser).toHaveBeenCalledWith("x1", "Spam");
    expect(hook.current.success).toBe("Account suspended.");
    await act(() => hook.current.send(false));
    expect(hook.current.success).toBe("Account reactivated.");
  });

  test("badReasonStaysInTheSheet", async () => {
    jest.mocked(suspendUser).mockRejectedValue(new ApiError(400, "Invalid", { reason: "Required" }));
    const hook = await open();
    await act(async () => hook.current.setSheet(true));
    await act(() => hook.current.send(true));
    expect(hook.current.reasonError).toBe("Required");
    expect(hook.current.sheet).toBe(true);
  });

  test("changedElsewhereReloads", async () => {
    jest.mocked(suspendUser).mockRejectedValue(new ApiError(409, "Already suspended"));
    const hook = await open();
    await act(() => hook.current.send(true));
    await waitFor(() => expect(getUser).toHaveBeenCalledTimes(2));
  });
});
