import { act, renderHook, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { getProfile, saveProfile } from "@/features/profile/api";
import { useProfile } from "@/features/profile/hooks/useProfile";
import { ApiError } from "@/shared/api/client";
import { navigation } from "@/__tests__/helpers/router";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/features/profile/api", () => ({ getProfile: jest.fn(), saveProfile: jest.fn() }));

const student = { fullName: "An", contactEmail: "an@b.com", portfolioLinks: [], complete: true } as never;

async function profile() {
  const view = await renderHook(() => useProfile());
  await waitFor(() => expect(view.result.current.filled).toBe(true));
  return view.result;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.mocked(getProfile).mockResolvedValue(student);
});

test("leaving_withUnsavedChangesAsksFirst", async () => {
  const hook = await profile();
  expect(navigation.addListener).not.toHaveBeenCalled();
  await act(async () => hook.current.set("fullName")("Binh"));
  const [type, guard] = navigation.addListener.mock.calls[0];
  expect(type).toBe("beforeRemove");
  const event = { preventDefault: jest.fn(), data: { action: "BACK" } };
  await act(async () => guard(event));
  expect(event.preventDefault).toHaveBeenCalled();
  jest.mocked(Alert.alert).mock.calls[0][2]![1].onPress!();
  expect(navigation.dispatch).toHaveBeenCalledWith("BACK");
});

test("save_failureKeepsTheTypedText", async () => {
  jest.mocked(saveProfile).mockRejectedValue(new ApiError(500, "Server error"));
  const hook = await profile();
  await act(async () => hook.current.set("fullName")("Binh"));
  await act(() => hook.current.save());
  expect(hook.current.form.fullName).toBe("Binh");
  expect(hook.current.message).toBe("Server error");
});

test("save_dropsEmptyLinkRows", async () => {
  jest.mocked(saveProfile).mockResolvedValue(student);
  const hook = await profile();
  await act(async () => hook.current.addLink());
  await act(async () => hook.current.addLink());
  await act(async () => hook.current.setLink(1, "label")("Git"));
  await act(async () => hook.current.setLink(1, "url")("https://x.dev"));
  await act(() => hook.current.save());
  expect(saveProfile).toHaveBeenCalledWith(expect.objectContaining({ portfolioLinks: [{ label: "Git", url: "https://x.dev" }] }));
  expect(hook.current.success).toBe("Profile saved.");
});

test("save_invalidFormIsNotSent", async () => {
  const hook = await profile();
  await act(async () => hook.current.addLink());
  await act(async () => hook.current.removeLink(0));
  await act(async () => hook.current.set("fullName")(""));
  await act(() => hook.current.save());
  expect(hook.current.errors.fullName).toBe("Full name is required");
  expect(saveProfile).not.toHaveBeenCalled();
});
