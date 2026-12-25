import { act, renderHook, waitFor } from "@testing-library/react-native";
import * as DocumentPicker from "expo-document-picker";
import { Alert } from "react-native";
import { deleteCv, listCvs, renameCv, uploadCv } from "@/features/cvs/api";
import { useCvList } from "@/features/cvs/hooks/useCvList";
import { ApiError } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("@/shared/lib/pdf", () => ({ openPdf: jest.fn() }));
jest.mock("@/features/cvs/api", () => ({
  listCvs: jest.fn(), uploadCv: jest.fn(), renameCv: jest.fn(), deleteCv: jest.fn(),
  cvDownloadPath: (id: string) => `/cvs/${id}/file`,
}));

const cv = { id: "c1", displayName: "Main CV" } as never;
const pickReturns = (asset: object) =>
  jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({ canceled: false, assets: [asset] } as never);

async function list() {
  const view = await renderHook(() => useCvList());
  await waitFor(() => expect(view.result.current.cvs.data).toBeTruthy());
  return view.result;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
  jest.mocked(listCvs).mockResolvedValue([cv]);
});

test.each([
  [{ name: "photo.png", mimeType: "image/png", size: 10 }, "Choose a PDF file"],
  [{ name: "big.pdf", mimeType: "application/pdf", size: 11 * 1024 * 1024 }, "The file is larger than 10 MB"],
])("pick_refusesAWrongFile %#", async (asset, message) => {
  pickReturns({ uri: "file:///x", ...asset });
  const hook = await list();
  await act(() => hook.current.pick());
  expect(hook.current.errors.file).toBe(message);
  expect(hook.current.picked).toBeNull();
});

test("upload_addsThePickedPdfAndReloads", async () => {
  pickReturns({ uri: "file:///a.pdf", name: "Resume.pdf", mimeType: "application/pdf", size: 100 });
  jest.mocked(uploadCv).mockResolvedValue(cv);
  const hook = await list();
  await act(() => hook.current.pick());
  expect(hook.current.displayName).toBe("Resume");
  await act(() => hook.current.upload());
  expect(hook.current.success).toBe('"Main CV" was added to your library.');
  expect(hook.current.picked).toBeNull();
  expect(listCvs).toHaveBeenCalledTimes(2);
});

test("upload_failureKeepsThePickedFile", async () => {
  pickReturns({ uri: "file:///a.pdf", name: "a.pdf", size: 100 });
  jest.mocked(uploadCv).mockRejectedValue(new ApiError(400, "Invalid", { file: "Not a PDF" }));
  const hook = await list();
  await act(() => hook.current.pick());
  await act(() => hook.current.upload());
  expect(hook.current.errors.file).toBe("Not a PDF");
  expect(hook.current.picked).not.toBeNull();
});

test("pick_pickerFailureIsReported", async () => {
  jest.mocked(DocumentPicker.getDocumentAsync).mockRejectedValue(new Error("busy"));
  const hook = await list();
  await act(() => hook.current.pick());
  expect(hook.current.message).toBe("Could not open the file picker: busy");
});

test("openCv_showsTheError", async () => {
  jest.mocked(openPdf).mockRejectedValue(new Error("No PDF viewer"));
  const hook = await list();
  await act(() => hook.current.openCv(cv));
  expect(openPdf).toHaveBeenCalledWith("/cvs/c1/file", "Main CV");
  expect(hook.current.message).toBe("No PDF viewer");
});

test("rename_blankNameIsRefusedThenSaved", async () => {
  jest.mocked(renameCv).mockResolvedValue({ id: "c1", displayName: "New" } as never);
  const hook = await list();
  await act(async () => hook.current.startRename(cv));
  await act(async () => hook.current.setNewName("  "));
  await act(() => hook.current.saveName());
  expect(hook.current.renameError).toBe("Enter a name");
  expect(renameCv).not.toHaveBeenCalled();
  await act(async () => hook.current.setNewName(" New "));
  await act(() => hook.current.saveName());
  expect(renameCv).toHaveBeenCalledWith("c1", "New");
  expect(hook.current.renaming).toBeNull();
});

test.each([
  ["rename", async (hook: { current: ReturnType<typeof useCvList> }) => {
    jest.mocked(renameCv).mockRejectedValue(new ApiError(404, "CV not found"));
    await act(async () => hook.current.startRename(cv));
    await act(() => hook.current.saveName());
  }],
  ["remove", async (hook: { current: ReturnType<typeof useCvList> }) => {
    jest.mocked(deleteCv).mockRejectedValue(new ApiError(404, "CV not found"));
    await act(async () => hook.current.confirmDelete(cv));
    await act(async () => jest.mocked(Alert.alert).mock.calls[0][2]![1].onPress!());
  }],
])("%s_alreadyRemovedElsewhereRefreshesTheList", async (_name, run) => {
  const hook = await list();
  await run(hook);
  await waitFor(() => expect(listCvs).toHaveBeenCalledTimes(2));
});

test("remove_successIsConfirmed", async () => {
  jest.mocked(deleteCv).mockResolvedValue(undefined as never);
  const hook = await list();
  await act(async () => hook.current.confirmDelete(cv));
  await act(async () => jest.mocked(Alert.alert).mock.calls[0][2]![1].onPress!());
  expect(hook.current.success).toBe('"Main CV" was removed.');
});
