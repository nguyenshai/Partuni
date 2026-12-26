import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import { cvDownloadPath, deleteCv, listCvs, renameCv, uploadCv } from "@/features/cvs/api";
import { useCvList } from "@/features/cvs/hooks/useCvList";
import { useScanCv } from "@/features/cvs/hooks/useScanCv";
import { MAX_SCAN_PAGES, movePage, pagesHtml, removePage, SCAN_QUALITY, scanName, uploadScan } from "@/features/cvs/scan";
import CvListScreen from "@/features/cvs/screens/CvListScreen";
import ScanCvScreen from "@/features/cvs/screens/ScanCvScreen";
import { ApiError, request } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";
import { MAX_CV_BYTES } from "@/shared/lib/validation";

jest.mock("@/shared/api/client", () => ({ ...jest.requireActual("@/shared/api/client"), request: jest.fn() }));
jest.mock("@/shared/lib/pdf", () => ({ openPdf: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useFocusEffect: (effect: () => void) => {
    const { useEffect } = require("react");
    useEffect(effect, [effect]);
  },
}));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));
jest.mock("expo-image-picker", () => ({ requestCameraPermissionsAsync: jest.fn(), launchCameraAsync: jest.fn() }));
jest.mock("expo-print", () => ({ printToFileAsync: jest.fn() }));
jest.mock("expo-file-system/legacy", () => ({ getInfoAsync: jest.fn() }));
jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mockRequest = request as jest.Mock;
const mockOpenPdf = openPdf as jest.Mock;
const mockPickDocument = DocumentPicker.getDocumentAsync as jest.Mock;
const mockPermission = ImagePicker.requestCameraPermissionsAsync as jest.Mock;
const mockCamera = ImagePicker.launchCameraAsync as jest.Mock;
const mockPrint = Print.printToFileAsync as jest.Mock;
const mockInfo = FileSystem.getInfoAsync as jest.Mock;
const mockPush = router.push as jest.Mock;
const mockBack = router.back as jest.Mock;

const cv = {
  id: "cv1",
  displayName: "Resume",
  originalFilename: "resume.pdf",
  sizeBytes: 2048,
  uploadedAt: "2026-01-02T03:04:00Z",
};

let alertSpy: jest.SpyInstance;
let appendSpy: jest.SpyInstance;

beforeEach(() => {
  [mockRequest, mockOpenPdf, mockPickDocument, mockPermission, mockCamera, mockPrint, mockInfo, mockPush, mockBack].forEach((m) =>
    m.mockReset(),
  );
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  appendSpy = jest.spyOn(FormData.prototype, "append").mockImplementation(() => {});
});

afterEach(() => {
  alertSpy.mockRestore();
  appendSpy.mockRestore();
  jest.useRealTimers();
});

function deferred<T = unknown>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** GET /cvs answers with `list`; every other request goes to `other`. */
function serve(list: unknown[] = [cv], other: (path: string, options: { method: string }) => unknown = async () => cv) {
  mockRequest.mockImplementation((path: string, options?: { method: string }) =>
    options ? other(path, options) : Promise.resolve(list),
  );
}

const listCalls = () => mockRequest.mock.calls.filter((call) => call[1] === undefined).length;

function pickAsset(asset: Record<string, unknown>) {
  mockPickDocument.mockResolvedValue({ canceled: false, assets: [{ uri: "file:///a.pdf", ...asset }] });
}

function cameraReturns(...pictures: string[]) {
  mockPermission.mockResolvedValue({ granted: true });
  for (const base64 of pictures) mockCamera.mockResolvedValueOnce({ canceled: false, assets: [{ base64 }] });
}

function deviceBuildsPdf(size = 100) {
  mockPrint.mockResolvedValue({ uri: "file:///scan.pdf" });
  mockInfo.mockResolvedValue({ exists: true, size });
}

describe("api", () => {
  test("api listCvs returns the server list", async () => {
    mockRequest.mockResolvedValue([cv]);
    await expect(listCvs()).resolves.toEqual([cv]);
    expect(mockRequest).toHaveBeenCalledWith("/cvs");
  });

  test("api uploadCv posts the file and the trimmed name", async () => {
    mockRequest.mockResolvedValue(cv);
    await expect(uploadCv({ uri: "u", name: "n.pdf", mimeType: "application/x-pdf" }, "  Mine  ")).resolves.toEqual(cv);
    expect(appendSpy.mock.calls).toEqual([
      ["file", { uri: "u", name: "n.pdf", type: "application/x-pdf" }],
      ["displayName", "Mine"],
    ]);
    expect(mockRequest).toHaveBeenCalledWith("/cvs", { method: "POST", body: expect.any(FormData) });
  });

  test.each([undefined, "", "   "])("api uploadCv omits a blank name (%p) and defaults the type", async (name) => {
    mockRequest.mockResolvedValue(cv);
    await uploadCv({ uri: "u", name: "n.pdf", mimeType: null }, name);
    expect(appendSpy.mock.calls).toEqual([["file", { uri: "u", name: "n.pdf", type: "application/pdf" }]]);
  });

  test("api renameCv patches an encoded id", async () => {
    mockRequest.mockResolvedValue(cv);
    await expect(renameCv("a/b c", "New")).resolves.toEqual(cv);
    expect(mockRequest).toHaveBeenCalledWith("/cvs/a%2Fb%20c", { method: "PATCH", body: { displayName: "New" } });
  });

  test("api deleteCv resolves with nothing", async () => {
    mockRequest.mockResolvedValue("ignored");
    await expect(deleteCv("a b")).resolves.toBeUndefined();
    expect(mockRequest).toHaveBeenCalledWith("/cvs/a%20b", { method: "DELETE" });
  });

  test("api deleteCv passes on a failure", async () => {
    mockRequest.mockRejectedValue(new ApiError(404, "Not found."));
    await expect(deleteCv("x")).rejects.toMatchObject({ status: 404 });
  });

  test("api cvDownloadPath encodes the id", () => {
    expect(cvDownloadPath("a?b")).toBe("/cvs/a%3Fb/download");
  });
});

describe("useCvList", () => {
  async function setup() {
    const hook = await renderHook(() => useCvList());
    await waitFor(() => expect(hook.result.current.cvs.loading).toBe(false));
    return hook.result;
  }

  test("useCvList loads the list", async () => {
    serve();
    const result = await setup();
    expect(result.current.cvs.data).toEqual([cv]);
    expect(result.current.picked).toBeNull();
  });

  test("useCvList pick selects a PDF and suggests a name", async () => {
    serve();
    pickAsset({ name: "My CV.PDF", size: MAX_CV_BYTES });
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    expect(result.current.picked).toEqual({
      uri: "file:///a.pdf",
      name: "My CV.PDF",
      mimeType: "application/pdf",
      size: MAX_CV_BYTES,
    });
    expect(result.current.displayName).toBe("My CV");
    expect(mockPickDocument).toHaveBeenCalledWith({ type: "application/pdf", copyToCacheDirectory: true, multiple: false });
  });

  test("useCvList pick falls back to cv.pdf when the asset has no name", async () => {
    serve();
    pickAsset({ name: "", mimeType: "application/pdf" });
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    expect(result.current.picked?.name).toBe("cv.pdf");
    expect(result.current.displayName).toBe("cv");
  });

  test("useCvList pick accepts a .pdf name with another MIME type", async () => {
    serve();
    pickAsset({ name: "a.pdf", mimeType: "image/png" });
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    // Possible defect: the extension alone is enough and the non-PDF type is sent to the server.
    expect(result.current.picked?.mimeType).toBe("image/png");
  });

  test.each([
    [{ name: "a.png", mimeType: "image/png" }, "Choose a PDF file"],
    [{ name: "a.pdf", size: MAX_CV_BYTES + 1 }, "The file is larger than 10 MB"],
  ])("useCvList pick rejects %p", async (asset, reason) => {
    serve();
    pickAsset(asset);
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    expect(result.current.picked).toBeNull();
    expect(result.current.errors).toEqual({ file: reason });
  });

  test.each([{ canceled: true, assets: null }, { canceled: false, assets: [] }, { canceled: false }])(
    "useCvList pick ignores an empty result %p",
    async (answer) => {
      serve();
      mockPickDocument.mockResolvedValue(answer);
      const result = await setup();
      await act(async () => {
        await result.current.pick();
      });
      expect(result.current.picked).toBeNull();
      expect(result.current.message).toBeNull();
    },
  );

  test("useCvList pick reports a picker failure", async () => {
    serve();
    mockPickDocument.mockRejectedValue(new Error("boom"));
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    expect(result.current.message).toBe("Could not open the file picker: boom");
  });

  test("useCvList upload does nothing without a file", async () => {
    serve();
    const result = await setup();
    await act(async () => {
      await result.current.upload();
    });
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(result.current.success).toBeNull();
  });

  test("useCvList upload clears the selection and reloads", async () => {
    serve();
    pickAsset({ name: "a.pdf" });
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    await act(async () => {
      await result.current.upload();
    });
    expect(result.current.success).toBe('"Resume" was added to your library.');
    expect(result.current.picked).toBeNull();
    expect(result.current.displayName).toBe("");
    expect(result.current.uploading).toBe(false);
    await waitFor(() => expect(listCalls()).toBe(2));
  });

  test("useCvList upload keeps the selection and shows field errors", async () => {
    serve([cv], async () => {
      throw new ApiError(400, "Invalid data.", { file: "Unreadable" });
    });
    pickAsset({ name: "a.pdf" });
    const result = await setup();
    await act(async () => {
      await result.current.pick();
    });
    await act(async () => {
      await result.current.upload();
    });
    expect(result.current.message).toBe("Invalid data.");
    expect(result.current.errors).toEqual({ file: "Unreadable" });
    expect(result.current.picked?.name).toBe("a.pdf");
    expect(result.current.uploading).toBe(false);
  });

  test("useCvList openCv ignores a double tap while opening", async () => {
    serve();
    const opening = deferred<void>();
    mockOpenPdf.mockReturnValue(opening.promise);
    const result = await setup();
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.openCv(cv);
      result.current.openCv(cv);
    });
    expect(result.current.openingId).toBe("cv1");
    expect(mockOpenPdf).toHaveBeenCalledTimes(1);
    expect(mockOpenPdf).toHaveBeenCalledWith("/cvs/cv1/download", "Resume");
    await act(async () => {
      opening.resolve();
      await first;
    });
    expect(result.current.openingId).toBeNull();
  });

  test("useCvList openCv shows a failure and allows another try", async () => {
    serve();
    mockOpenPdf.mockRejectedValue(new ApiError(404, "The CV could not be found."));
    const result = await setup();
    await act(async () => {
      await result.current.openCv(cv);
    });
    expect(result.current.message).toBe("The CV could not be found.");
    await act(async () => {
      await result.current.openCv(cv);
    });
    expect(mockOpenPdf).toHaveBeenCalledTimes(2);
  });

  test("useCvList saveName does nothing when no CV is being renamed", async () => {
    serve();
    const result = await setup();
    await act(async () => {
      await result.current.saveName();
    });
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  test("useCvList saveName rejects a blank name", async () => {
    serve();
    const result = await setup();
    await act(async () => result.current.startRename(cv));
    expect(result.current.newName).toBe("Resume");
    await act(async () => result.current.setNewName("   "));
    await act(async () => {
      await result.current.saveName();
    });
    expect(result.current.renameError).toBe("Enter a name");
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  test("useCvList saveName sends the trimmed name and reloads", async () => {
    serve([cv], async () => ({ ...cv, displayName: "New" }));
    const result = await setup();
    await act(async () => result.current.startRename(cv));
    await act(async () => result.current.setNewName("  New "));
    await act(async () => {
      await result.current.saveName();
    });
    expect(mockRequest).toHaveBeenCalledWith("/cvs/cv1", { method: "PATCH", body: { displayName: "New" } });
    expect(result.current.renaming).toBeNull();
    expect(result.current.success).toBe('Renamed to "New".');
    await waitFor(() => expect(listCalls()).toBe(2));
  });

  test("useCvList saveName ignores a second call once saving is rendered", async () => {
    const saving = deferred();
    serve([cv], () => saving.promise);
    const result = await setup();
    await act(async () => result.current.startRename(cv));
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.saveName();
    });
    expect(result.current.savingName).toBe(true);
    await act(async () => {
      await result.current.saveName();
    });
    expect(mockRequest).toHaveBeenCalledTimes(2);
    await act(async () => {
      saving.resolve(cv);
      await first;
    });
    expect(result.current.savingName).toBe(false);
  });

  test.each([
    [new ApiError(400, "Invalid data.", { displayName: "Too long" }), "Too long", 1],
    [new ApiError(500, "Server error."), "Server error.", 1],
    [new ApiError(404, "Not found."), "Not found.", 2],
  ])("useCvList saveName handles %p", async (error, shown, loads) => {
    serve([cv], async () => {
      throw error;
    });
    const result = await setup();
    await act(async () => result.current.startRename(cv));
    await act(async () => {
      await result.current.saveName();
    });
    expect(result.current.renameError).toBe(shown);
    expect(result.current.renaming).toEqual(cv);
    await waitFor(() => expect(listCalls()).toBe(loads));
  });

  test("useCvList confirmDelete asks first and removes on confirm", async () => {
    serve();
    const result = await setup();
    await act(async () => result.current.confirmDelete(cv));
    expect(alertSpy).toHaveBeenCalledWith("Remove CV", expect.stringContaining('"Resume"'), expect.any(Array));
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => {
      await alertSpy.mock.calls[0][2][1].onPress();
    });
    expect(mockRequest).toHaveBeenCalledWith("/cvs/cv1", { method: "DELETE" });
    expect(result.current.success).toBe('"Resume" was removed.');
    expect(result.current.deletingId).toBeNull();
    await waitFor(() => expect(listCalls()).toBe(2));
  });

  test.each([
    [new ApiError(404, "Not found."), 2],
    [new ApiError(409, "In use."), 1],
  ])("useCvList remove failure %p", async (error, loads) => {
    serve([cv], async () => {
      throw error;
    });
    const result = await setup();
    await act(async () => result.current.confirmDelete(cv));
    await act(async () => {
      await alertSpy.mock.calls[0][2][1].onPress();
    });
    expect(result.current.message).toBe(error.message);
    expect(result.current.deletingId).toBeNull();
    await waitFor(() => expect(listCalls()).toBe(loads));
  });
});

describe("useScanCv", () => {
  async function setup() {
    return (await renderHook(() => useScanCv())).result;
  }
  type Result = Awaited<ReturnType<typeof setup>>;

  async function capture(result: Result, index?: number) {
    await act(async () => {
      await result.current.capture(index);
    });
  }

  test("useScanCv capture adds and retakes pages", async () => {
    cameraReturns("A", "B", "C");
    const result = await setup();
    await capture(result);
    await capture(result);
    await capture(result, 0);
    expect(result.current.pages).toEqual(["C", "B"]);
    expect(mockCamera).toHaveBeenCalledWith({ mediaTypes: ["images"], quality: SCAN_QUALITY, base64: true });
  });

  test("useScanCv move and remove rearrange pages", async () => {
    cameraReturns("A", "B");
    const result = await setup();
    await capture(result);
    await capture(result);
    await act(async () => result.current.move(1, 0));
    expect(result.current.pages).toEqual(["B", "A"]);
    await act(async () => result.current.remove(0));
    expect(result.current.pages).toEqual(["A"]);
  });

  test.each([{ canceled: true }, { canceled: false, assets: [] }, { canceled: false, assets: [{}] }])(
    "useScanCv capture ignores a result without a picture %p",
    async (answer) => {
      mockPermission.mockResolvedValue({ granted: true });
      mockCamera.mockResolvedValue(answer);
      const result = await setup();
      await capture(result);
      expect(result.current.pages).toEqual([]);
      expect(result.current.message).toBeNull();
    },
  );

  test("useScanCv capture explains a denied permission and leaves", async () => {
    mockPermission.mockResolvedValue({ granted: false });
    const result = await setup();
    await capture(result);
    expect(alertSpy).toHaveBeenCalledWith("Camera access needed", expect.any(String), expect.any(Array));
    expect(mockCamera).not.toHaveBeenCalled();
    alertSpy.mock.calls[0][2][0].onPress();
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  test("useScanCv capture reports a camera failure", async () => {
    mockPermission.mockRejectedValue(new Error("no camera"));
    const result = await setup();
    await capture(result);
    expect(result.current.message).toBe("Could not use the camera: no camera");
  });

  test("useScanCv capture stops at the page limit but still allows a retake", async () => {
    cameraReturns(...Array.from({ length: MAX_SCAN_PAGES }, (_, i) => `P${i}`), "NEW");
    const result = await setup();
    for (let i = 0; i < MAX_SCAN_PAGES; i++) await capture(result);
    await capture(result);
    expect(result.current.message).toBe("A scan can have at most 20 pages.");
    expect(mockCamera).toHaveBeenCalledTimes(MAX_SCAN_PAGES);
    await capture(result, 0);
    expect(result.current.pages[0]).toBe("NEW");
    expect(result.current.pages).toHaveLength(MAX_SCAN_PAGES);
  });

  test("useScanCv upload does nothing without pages", async () => {
    const result = await setup();
    await act(async () => {
      await result.current.upload();
    });
    expect(mockPrint).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(false);
  });

  test.each([
    [{ exists: true, size: 100 }],
    [{ exists: false }],
    [{ exists: true }],
  ])("useScanCv upload prints A4, uploads and goes back with file info %p", async (info) => {
    cameraReturns("A");
    mockPrint.mockResolvedValue({ uri: "file:///scan.pdf" });
    mockInfo.mockResolvedValue(info);
    mockRequest.mockResolvedValue(cv);
    const result = await setup();
    await capture(result);
    await act(async () => result.current.setDisplayName("Mine"));
    await act(async () => {
      await result.current.upload();
    });
    expect(mockPrint).toHaveBeenCalledWith({ html: pagesHtml(["A"]), width: 595, height: 842 });
    expect(appendSpy).toHaveBeenCalledWith("displayName", "Mine");
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(false);
  });

  test("useScanCv upload failure keeps the pages", async () => {
    cameraReturns("A");
    deviceBuildsPdf();
    mockRequest.mockRejectedValue(new ApiError(400, "Invalid data.", { file: "Bad PDF" }));
    const result = await setup();
    await capture(result);
    await act(async () => {
      await result.current.upload();
    });
    expect(result.current.pages).toEqual(["A"]);
    expect(result.current.message).toBe("Invalid data.");
    expect(result.current.fileError).toBe("Bad PDF");
    expect(result.current.busy).toBe(false);
    expect(mockBack).not.toHaveBeenCalled();
  });

  test("useScanCv upload blocks a double send and the camera while busy", async () => {
    cameraReturns("A");
    const printing = deferred();
    mockPrint.mockReturnValue(printing.promise);
    mockInfo.mockResolvedValue({ exists: true, size: 1 });
    mockRequest.mockResolvedValue(cv);
    const result = await setup();
    await capture(result);
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.upload();
      result.current.upload();
    });
    expect(result.current.busy).toBe(true);
    await capture(result);
    expect(mockPrint).toHaveBeenCalledTimes(1);
    expect(mockCamera).toHaveBeenCalledTimes(1);
    await act(async () => {
      printing.resolve({ uri: "u" });
      await first;
    });
    expect(result.current.busy).toBe(false);
  });
});

describe("scan", () => {
  const pages = ["a", "b", "c"];
  const deps = () => ({
    print: jest.fn().mockResolvedValue({ uri: "u" }),
    sizeOf: jest.fn().mockResolvedValue(MAX_CV_BYTES),
    upload: jest.fn().mockResolvedValue(cv),
  });

  test("scan movePage moves a page without changing the input", () => {
    expect(movePage(pages, 0, 2)).toEqual(["b", "c", "a"]);
    expect(movePage(pages, 2, 0)).toEqual(["c", "a", "b"]);
    expect(pages).toEqual(["a", "b", "c"]);
  });

  test.each([
    [-1, 0],
    [0, 3],
    [1, 1],
    [0.5, 1],
  ])("scan movePage returns the same list for %p to %p", (from, to) => {
    expect(movePage(pages, from, to)).toBe(pages);
  });

  test("scan removePage removes first and last", () => {
    expect(removePage(pages, 0)).toEqual(["b", "c"]);
    expect(removePage(pages, 2)).toEqual(["a", "b"]);
  });

  test.each([-1, 3, 1.5])("scan removePage returns the same list for index %p", (index) => {
    expect(removePage(pages, index)).toBe(pages);
  });

  test("scan pagesHtml breaks before every page after the first", () => {
    const html = pagesHtml(["X", "Y"]);
    expect(html).toContain('<div class="sheet"><img src="data:image/jpeg;base64,X" /></div>');
    expect(html).toContain('<div class="sheet" style="page-break-before: always"><img src="data:image/jpeg;base64,Y" /></div>');
    expect(pagesHtml([])).toContain("<body></body>");
  });

  test("scan scanName trims the typed name", () => {
    expect(scanName("  Mine ")).toBe("Mine");
  });

  test("scan scanName defaults to the UTC date", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-03-01T20:00:00Z"));
    // Possible defect: it is already 2 March in Vietnam (UTC+7).
    expect(scanName("   ")).toBe("Scanned CV 2026-03-01");
  });

  test("scan uploadScan accepts exactly 10 MB", async () => {
    const d = deps();
    await expect(uploadScan(["a"], " Mine ", d)).resolves.toEqual({ ok: true, cv });
    expect(d.upload).toHaveBeenCalledWith({ uri: "u", name: "Mine.pdf", mimeType: "application/pdf" }, "Mine");
  });

  test("scan uploadScan refuses more than 10 MB", async () => {
    const d = deps();
    d.sizeOf.mockResolvedValue(MAX_CV_BYTES + 1);
    const reason = "The scan is larger than 10 MB. Remove a page or retake it, then try again.";
    await expect(uploadScan(["a"], "n", d)).resolves.toEqual({ ok: false, message: reason, fileError: reason });
    expect(d.upload).not.toHaveBeenCalled();
  });

  test("scan uploadScan uploads when the size is unknown", async () => {
    const d = deps();
    d.sizeOf.mockResolvedValue(null);
    await expect(uploadScan(["a"], "n", d)).resolves.toEqual({ ok: true, cv });
  });

  test("scan uploadScan returns a print failure instead of throwing", async () => {
    const d = deps();
    d.print.mockRejectedValue(new Error("print failed"));
    await expect(uploadScan(["a"], "n", d)).resolves.toEqual({ ok: false, message: "print failed", fileError: null });
  });

  test("scan uploadScan returns the server file error", async () => {
    const d = deps();
    d.upload.mockRejectedValue(new ApiError(400, "Invalid data.", { file: "Bad PDF" }));
    await expect(uploadScan(["a"], "n", d)).resolves.toEqual({ ok: false, message: "Invalid data.", fileError: "Bad PDF" });
  });
});

describe("CvListScreen", () => {
  async function open() {
    await render(<CvListScreen />);
    await screen.findByText("Resume");
  }

  test("CvListScreen lists CVs with size and date", async () => {
    serve();
    await open();
    expect(screen.getByText("resume.pdf · 2 KB")).toBeOnTheScreen();
    expect(screen.getByText("Uploaded 02/01/2026 10:04 (UTC+7)")).toBeOnTheScreen();
  });

  test("CvListScreen shows the empty state", async () => {
    serve([]);
    await render(<CvListScreen />);
    expect(await screen.findByText("You have not uploaded any CV yet.")).toBeOnTheScreen();
  });

  test("CvListScreen shows a load error and retries", async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(503, "The server is unavailable. Try again.")).mockResolvedValue([cv]);
    await render(<CvListScreen />);
    expect(await screen.findByText("The server is unavailable. Try again.")).toBeOnTheScreen();
    expect(screen.queryByText("You have not uploaded any CV yet.")).toBeNull();
    await fireEvent.press(screen.getByTestId("cvs.retryButton"));
    expect(await screen.findByText("Resume")).toBeOnTheScreen();
  });

  test("CvListScreen opens the scan screen", async () => {
    serve();
    await open();
    await fireEvent.press(screen.getByTestId("cvs.scanButton"));
    expect(mockPush).toHaveBeenCalledWith("/(student)/scan-cv");
  });

  test("CvListScreen picks and uploads a file", async () => {
    serve();
    pickAsset({ name: "new.pdf", size: 2048 });
    await open();
    await fireEvent.press(screen.getByTestId("cvs.chooseButton"));
    expect(await screen.findByText("Selected: new.pdf (2 KB)")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId("cvs.displayName"), "Better");
    await fireEvent.press(screen.getByTestId("cvs.uploadButton"));
    expect(await screen.findByText('"Resume" was added to your library.')).toBeOnTheScreen();
    expect(appendSpy).toHaveBeenCalledWith("displayName", "Better");
    expect(screen.getByTestId("cvs.chooseButton")).toBeOnTheScreen();
  });

  test("CvListScreen shows a file error", async () => {
    serve();
    pickAsset({ name: "a.txt", mimeType: "text/plain" });
    await open();
    await fireEvent.press(screen.getByTestId("cvs.chooseButton"));
    expect(await screen.findByText("Choose a PDF file")).toBeOnTheScreen();
  });

  test("CvListScreen disables Open while a CV is opening", async () => {
    serve();
    const opening = deferred<void>();
    mockOpenPdf.mockReturnValue(opening.promise);
    await open();
    const pressed = fireEvent.press(screen.getByTestId("cvs.openButton.cv1"));
    await waitFor(() => expect(screen.getByTestId("cvs.openButton.cv1")).toBeDisabled());
    await act(async () => opening.resolve());
    await pressed;
    await waitFor(() => expect(screen.getByTestId("cvs.openButton.cv1")).toBeEnabled());
  });

  test("CvListScreen renames a CV in the sheet", async () => {
    serve([cv], async () => ({ ...cv, displayName: "New" }));
    await open();
    expect(screen.queryByTestId("cvs.renameInput")).toBeNull();
    await fireEvent.press(screen.getByTestId("cvs.renameButton.cv1"));
    expect(screen.getByTestId("cvs.renameInput")).toHaveDisplayValue("Resume");
    await fireEvent.changeText(screen.getByTestId("cvs.renameInput"), "New");
    await fireEvent.press(screen.getByTestId("cvs.renameSaveButton"));
    expect(await screen.findByText('Renamed to "New".')).toBeOnTheScreen();
    expect(screen.queryByTestId("cvs.renameInput")).toBeNull();
  });

  test("CvListScreen closes the rename sheet with Cancel", async () => {
    serve();
    await open();
    await fireEvent.press(screen.getByTestId("cvs.renameButton.cv1"));
    await fireEvent.press(screen.getByTestId("cvs.renameCancelButton"));
    expect(screen.queryByTestId("cvs.renameInput")).toBeNull();
  });

  test("CvListScreen removes a CV after confirmation", async () => {
    serve();
    await open();
    await fireEvent.press(screen.getByTestId("cvs.removeButton.cv1"));
    await act(async () => {
      await alertSpy.mock.calls[0][2][1].onPress();
    });
    expect(await screen.findByText('"Resume" was removed.')).toBeOnTheScreen();
  });
});

describe("ScanCvScreen", () => {
  const images = () =>
    Array.from(JSON.stringify(screen.toJSON()).matchAll(/data:image\/jpeg;base64,(\w+)/g), (m) => m[1]);

  async function openWith(...pictures: string[]) {
    cameraReturns(...pictures);
    await render(<ScanCvScreen />);
    for (let i = 0; i < pictures.length; i++) await fireEvent.press(screen.getByTestId("scanCv.captureButton"));
  }

  test("ScanCvScreen starts without pages or upload button", async () => {
    await openWith();
    expect(screen.getByText("Take first photo")).toBeOnTheScreen();
    expect(screen.queryByTestId("scanCv.uploadButton")).toBeNull();
    expect(screen.queryByTestId("scanCv.displayName")).toBeNull();
  });

  test("ScanCvScreen shows, moves and removes pages", async () => {
    await openWith("A", "B");
    expect(screen.getByText("Page 2 of 2")).toBeOnTheScreen();
    expect(screen.getByTestId("scanCv.moveUp.0")).toBeDisabled();
    expect(screen.getByTestId("scanCv.moveDown.1")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("scanCv.moveDown.0"));
    expect(images()).toEqual(["B", "A"]);
    await fireEvent.press(screen.getByTestId("scanCv.moveUp.1"));
    expect(images()).toEqual(["A", "B"]);
    await fireEvent.press(screen.getByTestId("scanCv.remove.0"));
    expect(images()).toEqual(["B"]);
  });

  test("ScanCvScreen retakes a page", async () => {
    await openWith("A");
    mockCamera.mockResolvedValueOnce({ canceled: false, assets: [{ base64: "Z" }] });
    await fireEvent.press(screen.getByTestId("scanCv.retake.0"));
    expect(images()).toEqual(["Z"]);
  });

  test("ScanCvScreen notes the page limit", async () => {
    await openWith(...Array.from({ length: MAX_SCAN_PAGES }, (_, i) => `P${i}`));
    expect(screen.getByText("That is the most pages a scan can have.")).toBeOnTheScreen();
  });

  test("ScanCvScreen disables controls while uploading", async () => {
    await openWith("A");
    const printing = deferred();
    mockPrint.mockReturnValue(printing.promise);
    mockInfo.mockResolvedValue({ exists: true, size: 1 });
    mockRequest.mockResolvedValue(cv);
    const pressed = fireEvent.press(screen.getByTestId("scanCv.uploadButton"));
    await waitFor(() => expect(screen.getByTestId("scanCv.uploadButton")).toBeDisabled());
    expect(screen.getByTestId("scanCv.captureButton")).toBeDisabled();
    expect(screen.getByTestId("scanCv.remove.0")).toBeDisabled();
    expect(screen.getByTestId("scanCv.displayName")).toHaveProp("editable", false);
    await act(async () => printing.resolve({ uri: "u" }));
    await pressed;
    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
  });

  test("ScanCvScreen shows a separate file error", async () => {
    await openWith("A");
    deviceBuildsPdf();
    mockRequest.mockRejectedValue(new ApiError(400, "Invalid data.", { file: "Bad PDF" }));
    await fireEvent.press(screen.getByTestId("scanCv.uploadButton"));
    expect(await screen.findByText("Invalid data.")).toBeOnTheScreen();
    expect(screen.getByTestId("scanCv.fileError")).toHaveTextContent("Bad PDF");
  });

  test("ScanCvScreen does not repeat a file error equal to the message", async () => {
    await openWith("A");
    deviceBuildsPdf(MAX_CV_BYTES + 1);
    await fireEvent.press(screen.getByTestId("scanCv.uploadButton"));
    expect(await screen.findByText(/larger than 10 MB/)).toBeOnTheScreen();
    expect(screen.queryByTestId("scanCv.fileError")).toBeNull();
  });
});
