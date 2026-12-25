import { fireEvent, render, screen } from "@testing-library/react-native";

import { useCvList } from "@/features/cvs/hooks/useCvList";
import { useScanCv } from "@/features/cvs/hooks/useScanCv";
import CvListScreen from "@/features/cvs/screens/CvListScreen";
import ScanCvScreen from "@/features/cvs/screens/ScanCvScreen";
import { router } from "../../../__tests__/helpers/ui";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/cvs/hooks/useCvList", () => ({ useCvList: jest.fn() }));
jest.mock("@/features/cvs/hooks/useScanCv", () => ({ useScanCv: jest.fn() }));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const cv = { id: "c1", displayName: "CV An", originalFilename: "an.pdf", sizeBytes: 100, uploadedAt: "2026-12-01T03:00:00Z" };
const state = (over: object = {}) => ({
  cvs: { data: [cv], loading: false, error: null, reload: jest.fn() }, picked: null, displayName: "", setDisplayName: jest.fn(), uploading: false, deletingId: null,
  errors: {}, message: null, success: null, openingId: null, openCv: jest.fn(), pick: jest.fn(), upload: jest.fn(), confirmDelete: jest.fn(),
  renaming: null, setRenaming: jest.fn(), newName: "", setNewName: jest.fn(), renameError: null, savingName: false, startRename: jest.fn(), saveName: jest.fn(), ...over,
});
const show = async (s: object) => {
  (useCvList as jest.Mock).mockReturnValue(s);
  await render(<CvListScreen />);
};

test("chooses a file, scans, opens, renames and removes", async () => {
  const s = state({ errors: { file: "Too large" } });
  await show(s);
  for (const id of ["cvs.chooseButton", "cvs.scanButton", "cvs.openButton.c1", "cvs.renameButton.c1", "cvs.removeButton.c1"]) await press(id);
  expect(s.pick).toHaveBeenCalled();
  expect(router.push).toHaveBeenCalledWith("/(student)/scan-cv");
  expect(s.openCv).toHaveBeenCalledWith(cv);
  expect(s.startRename).toHaveBeenCalledWith(cv);
  expect(s.confirmDelete).toHaveBeenCalledWith(cv);
});

test("uploads a picked file and saves a new name", async () => {
  const s = state({ picked: { name: "an.pdf", size: 100 }, renaming: cv });
  await show(s);
  for (const id of ["cvs.uploadButton", "cvs.chooseAnotherButton", "cvs.renameSaveButton", "cvs.renameCancelButton"]) await press(id);
  expect(s.upload).toHaveBeenCalled();
  expect(s.saveName).toHaveBeenCalled();
  expect(s.setRenaming).toHaveBeenCalledWith(null);
});

test("empty library", async () => {
  await show(state({ cvs: { data: [], loading: false, error: null, reload: jest.fn() } }));
  expect(screen.getByText("You have not uploaded any CV yet.")).toBeTruthy();
});

test("scan screen captures, reorders, removes and uploads", async () => {
  const s = { pages: ["aa", "bbb"], displayName: "", setDisplayName: jest.fn(), busy: false, message: "Failed", fileError: "Too big", capture: jest.fn(), remove: jest.fn(), move: jest.fn(), upload: jest.fn() };
  (useScanCv as jest.Mock).mockReturnValue(s);
  await render(<ScanCvScreen />);
  for (const id of ["scanCv.captureButton", "scanCv.moveDown.0", "scanCv.moveUp.1", "scanCv.retake.1", "scanCv.remove.0", "scanCv.uploadButton"]) await press(id);
  expect(s.move).toHaveBeenCalledWith(0, 1);
  expect(s.move).toHaveBeenCalledWith(1, 0);
  expect(s.capture).toHaveBeenCalledWith(1);
  expect(s.remove).toHaveBeenCalledWith(0);
  expect(s.upload).toHaveBeenCalled();
  expect(screen.getByTestId("scanCv.fileError")).toBeTruthy();
});

test("scan screen with no pages or the maximum", async () => {
  const base = { displayName: "", setDisplayName: jest.fn(), busy: false, message: null, fileError: null, capture: jest.fn(), remove: jest.fn(), move: jest.fn(), upload: jest.fn() };
  (useScanCv as jest.Mock).mockReturnValue({ ...base, pages: [] });
  await render(<ScanCvScreen />);
  expect(screen.queryByTestId("scanCv.uploadButton")).toBeNull();
  (useScanCv as jest.Mock).mockReturnValue({ ...base, pages: Array(20).fill("a") });
  await render(<ScanCvScreen />);
  expect(screen.getByText("That is the most pages a scan can have.")).toBeTruthy();
});
