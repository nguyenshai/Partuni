import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { ApiError, notifyUnauthorized } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";

jest.mock("expo-file-system/legacy", () => ({
  cacheDirectory: "file:///cache/",
  downloadAsync: jest.fn(),
  deleteAsync: jest.fn(),
}));
jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));
jest.mock("@/shared/api/client", () => {
  class ApiError extends Error {
    status: number;
    fields: Record<string, string>;
    constructor(status: number, message: string, fields?: Record<string, string>) {
      super(message);
      this.status = status;
      this.fields = fields ?? {};
    }
  }
  return {
    API_URL: "https://api.test",
    USE_MOCKS: false,
    ApiError,
    getToken: jest.fn(() => "t"),
    notifyUnauthorized: jest.fn(),
  };
});

const download = FileSystem.downloadAsync as jest.Mock;
const remove = FileSystem.deleteAsync as jest.Mock;
const share = Sharing.shareAsync as jest.Mock;
const available = Sharing.isAvailableAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  // clearAllMocks keeps implementations, so reset the ones tests override.
  remove.mockReset();
  share.mockReset();
  download.mockReset();
  available.mockResolvedValue(true);
});

describe("openPdf", () => {
  it("openPdf_ok_sharesFile", async () => {
    download.mockResolvedValue({ status: 200, uri: "file:///cache/CV_Lan.pdf" });
    await openPdf("/applications/1/cv", "CV/Lan");
    expect(download).toHaveBeenCalledWith(
      "https://api.test/applications/1/cv",
      "file:///cache/CV_Lan.pdf",
      { headers: { Authorization: "Bearer t" } },
    );
    expect(share).toHaveBeenCalledTimes(1);
    expect(share.mock.calls[0][0]).toMatch(/CV_Lan\.pdf$/);
    expect(share.mock.calls[0][1]).toEqual({ mimeType: "application/pdf" });
  });

  it("openPdf_404_throwsAndDeletes", async () => {
    download.mockResolvedValue({ status: 404, uri: "file:///cache/x.pdf" });
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({
      status: 404,
      message: "The CV could not be found.",
    });
    expect(remove).toHaveBeenCalledWith("file:///cache/x.pdf", { idempotent: true });
    expect(share).not.toHaveBeenCalled();
  });

  it("openPdf_401_triggersSignOut", async () => {
    download.mockResolvedValue({ status: 401, uri: "file:///cache/x.pdf" });
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({ status: 401 });
    expect(notifyUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("openPdf_403_and_other_statuses", async () => {
    download.mockResolvedValue({ status: 403, uri: "u" });
    await expect(openPdf("/p", "x")).rejects.toMatchObject({
      status: 403,
      message: "You are not allowed to open this CV.",
    });
    download.mockResolvedValue({ status: 500, uri: "u" });
    await expect(openPdf("/p", "x")).rejects.toMatchObject({
      status: 500,
      message: "Could not open the CV (500).",
    });
  });

  it.each([502, 503, 504])("openPdf_%i_saysServerUnavailable", async (status) => {
    download.mockResolvedValue({ status, uri: "u" });
    await expect(openPdf("/p", "x")).rejects.toMatchObject({
      status,
      message: "The server is unavailable. Try again.",
    });
  });

  it("openPdf_networkError_status0", async () => {
    download.mockRejectedValue(new Error("offline"));
    const err = await openPdf("/p", "x").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
    expect(err.message).toBe("Cannot reach the server. Check your internet connection, or try again in a few minutes.");
  });

  it("openPdf_sharingUnavailable_status0", async () => {
    available.mockResolvedValue(false);
    download.mockResolvedValue({ status: 200, uri: "u" });
    await expect(openPdf("/p", "x")).rejects.toMatchObject({
      status: 0,
      message: "Opening files is not available on this device.",
    });
    expect(share).not.toHaveBeenCalled();
  });
});

describe("openPdf cleanup", () => {
  const target = "file:///cache/x.pdf";

  it("deletes the partial file after a network throw", async () => {
    download.mockRejectedValue(new Error("dropped"));
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({ status: 0 });
    expect(remove).toHaveBeenCalledWith(target, { idempotent: true });
  });

  it.each([401, 403, 500])("deletes the file on status %i", async (status) => {
    download.mockResolvedValue({ status, uri: target });
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({ status });
    expect(remove).toHaveBeenCalledWith(target, { idempotent: true });
  });

  it("still throws the original ApiError when deleteAsync rejects", async () => {
    remove.mockRejectedValue(new Error("disk"));
    download.mockResolvedValue({ status: 404, uri: target });
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({
      status: 404,
      message: "The CV could not be found.",
    });
    download.mockRejectedValue(new Error("dropped"));
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({
      status: 0,
      message: "Cannot reach the server. Check your internet connection, or try again in a few minutes.",
    });
  });

  it("turns a shareAsync rejection into ApiError and deletes the file", async () => {
    download.mockResolvedValue({ status: 200, uri: target });
    share.mockRejectedValue(new Error("no app"));
    const err = await openPdf("/p", "x.pdf").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
    expect(err.message).toBe("Could not open the CV on this device.");
    expect(remove).toHaveBeenCalledWith(target, { idempotent: true });
  });

  it("deletes the file when sharing is unavailable", async () => {
    available.mockResolvedValue(false);
    download.mockResolvedValue({ status: 200, uri: target });
    await expect(openPdf("/p", "x.pdf")).rejects.toMatchObject({ status: 0 });
    expect(remove).toHaveBeenCalledWith(target, { idempotent: true });
  });
});

describe("openPdf mock mode", () => {
  it("openPdf_mockMode_status0", async () => {
    jest.resetModules();
    jest.doMock("@/shared/api/client", () => ({
      API_URL: "https://api.test",
      USE_MOCKS: true,
      ApiError: class extends Error {
        status: number;
        constructor(s: number, m: string) {
          super(m);
          this.status = s;
        }
      },
      getToken: () => "t",
      notifyUnauthorized: jest.fn(),
    }));
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { openPdf: open } = require("@/shared/lib/pdf");
    await expect(open("/p", "x")).rejects.toMatchObject({
      status: 0,
      message: "Opening PDFs is not available in fake-data mode.",
    });
  });
});
