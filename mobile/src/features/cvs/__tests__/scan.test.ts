import { ApiError } from "@/shared/api/client";
import { movePage, pagesHtml, removePage, scanName, uploadScan, type ScanDeps } from "@/features/cvs/scan";

const pages = ["a", "b", "c"];

test("movePage_movesOnePageToANewPlace", () => {
  expect(movePage(pages, 0, 2)).toEqual(["b", "c", "a"]);
  expect(movePage(pages, 2, 1)).toEqual(["a", "c", "b"]);
  expect(pages).toEqual(["a", "b", "c"]);
});

test("movePage_ignoresOutOfRangeMoves", () => {
  expect(movePage(pages, -1, 1)).toBe(pages);
  expect(movePage(pages, 0, 3)).toBe(pages);
  expect(movePage(pages, 3, 0)).toBe(pages);
  expect(movePage(pages, 1, 1)).toBe(pages);
});

test("removePage_dropsOnlyThatIndex", () => {
  expect(removePage(pages, 1)).toEqual(["a", "c"]);
  expect(removePage(pages, 5)).toBe(pages);
  expect(removePage(pages, -1)).toBe(pages);
});

test("pagesHtml_hasOnePageBreakPerPageAfterTheFirst", () => {
  const html = pagesHtml(["AAA", "BBB", "CCC"]);
  expect(html.match(/page-break-before:\s*always/g)).toHaveLength(2);
  expect(html.match(/<img /g)).toHaveLength(3);
  expect(html).toContain("data:image/jpeg;base64,AAA");
  expect(html.indexOf("AAA")).toBeLessThan(html.indexOf("BBB"));
  expect(pagesHtml(["AAA"]).match(/page-break-before:\s*always/g)).toBeNull();
});

test("scanName_usesTheTypedNameOrADefault", () => {
  expect(scanName("  My CV  ")).toBe("My CV");
  expect(scanName("   ")).toMatch(/^Scanned CV/);
});

function deps(over: Partial<ScanDeps>): ScanDeps {
  return {
    print: async () => ({ uri: "file:///scan.pdf" }),
    sizeOf: async () => 1000,
    upload: async (file, name) => ({ id: "cv1", displayName: name, originalFilename: file.name } as never),
    ...over,
  };
}

test("uploadScan_sendsThePdfWithTheName", async () => {
  let sent: { name: string; file: string } | null = null;
  const result = await uploadScan(
    ["a"],
    "Paper CV",
    deps({
      upload: async (file, name) => {
        sent = { name, file: file.name };
        return { id: "cv1", displayName: name } as never;
      },
    }),
  );
  expect(result.ok).toBe(true);
  expect(sent).toEqual({ name: "Paper CV", file: "Paper CV.pdf" });
});

test("uploadScan_overTenMegabytesKeepsThePagesAndShowsTheServersFileError", async () => {
  const kept = ["a", "b"];
  const result = await uploadScan(
    kept,
    "Big",
    deps({
      upload: async () => {
        throw new ApiError(400, "The file is larger than 10 MB", { file: "Larger than 10 MB" });
      },
    }),
  );
  expect(result).toEqual({ ok: false, message: "The file is larger than 10 MB", fileError: "Larger than 10 MB" });
  expect(kept).toEqual(["a", "b"]);
});

test("uploadScan_aPdfOverTheLimitIsNotSentAndExplainsWhy", async () => {
  let uploads = 0;
  const result = await uploadScan(
    ["a", "b"],
    "Big",
    deps({
      sizeOf: async () => 11 * 1024 * 1024,
      upload: async () => {
        uploads++;
        return {} as never;
      },
    }),
  );
  expect(uploads).toBe(0);
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.fileError).toMatch(/10 MB/);
});

test("uploadScan_aFailureOutsideTheFileFieldStillReturnsTheMessage", async () => {
  const result = await uploadScan(["a"], "X", deps({ upload: async () => { throw new Error("Network down"); } }));
  expect(result).toEqual({ ok: false, message: "Network down", fileError: null });
});
