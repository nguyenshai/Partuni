import { act, renderHook } from "@testing-library/react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import { Alert } from "react-native";
import { uploadCv } from "@/features/cvs/api";
import { useScanCv } from "@/features/cvs/hooks/useScanCv";
import { router } from "@/__tests__/helpers/router";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("expo-file-system/legacy", () => ({ getInfoAsync: jest.fn() }));
jest.mock("expo-image-picker", () => ({ requestCameraPermissionsAsync: jest.fn(), launchCameraAsync: jest.fn() }));
jest.mock("expo-print", () => ({ printToFileAsync: jest.fn() }));
jest.mock("@/features/cvs/api", () => ({ uploadCv: jest.fn() }));

const shot = (data: string) => ({ canceled: false, assets: [{ base64: data }] }) as never;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValue({ granted: true } as never);
  jest.mocked(Print.printToFileAsync).mockResolvedValue({ uri: "file:///scan.pdf" } as never);
  jest.mocked(FileSystem.getInfoAsync).mockResolvedValue({ exists: true, size: 100 } as never);
});

async function scan() {
  return (await renderHook(() => useScanCv())).result;
}

test("capture_addsRetakesMovesAndRemovesPages", async () => {
  jest.mocked(ImagePicker.launchCameraAsync)
    .mockResolvedValueOnce(shot("a")).mockResolvedValueOnce(shot("b")).mockResolvedValueOnce(shot("c"));
  const hook = await scan();
  await act(() => hook.current.capture());
  await act(() => hook.current.capture());
  await act(() => hook.current.capture(0));
  expect(hook.current.pages).toEqual(["c", "b"]);
  await act(async () => hook.current.move(0, 1));
  await act(async () => hook.current.remove(0));
  expect(hook.current.pages).toEqual(["c"]);
});

test("capture_withoutPermissionExplainsAndLeaves", async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValue({ granted: false } as never);
  const hook = await scan();
  await act(() => hook.current.capture());
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  jest.mocked(Alert.alert).mock.calls[0][2]![0].onPress!();
  expect(router.back).toHaveBeenCalled();
});

test("capture_cameraFailureIsReported", async () => {
  jest.mocked(ImagePicker.launchCameraAsync).mockRejectedValue(new Error("busy"));
  const hook = await scan();
  await act(() => hook.current.capture());
  expect(hook.current.message).toBe("Could not use the camera: busy");
});

test("upload_goesBackOnSuccess", async () => {
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue(shot("a"));
  jest.mocked(uploadCv).mockResolvedValue({} as never);
  const hook = await scan();
  await act(() => hook.current.capture());
  await act(() => hook.current.upload());
  expect(router.back).toHaveBeenCalled();
});

test("upload_failureKeepsThePages", async () => {
  jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue(shot("a"));
  jest.mocked(uploadCv).mockRejectedValue(new Error("offline"));
  const hook = await scan();
  await act(() => hook.current.capture());
  await act(() => hook.current.upload());
  expect(hook.current.message).toBe("offline");
  expect(hook.current.pages).toEqual(["a"]);
});
