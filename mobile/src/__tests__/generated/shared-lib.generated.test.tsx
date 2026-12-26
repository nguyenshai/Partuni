import { act, renderHook } from "@testing-library/react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { getToken, notifyUnauthorized } from "@/shared/api/client";
import {
  ARRANGEMENT_LABELS,
  AVAILABILITY_LABELS,
  deadlineToInput,
  EMPLOYMENT_LABELS,
  formatDate,
  formatDateTime,
  formatSize,
  inputToDeadline,
  PAY_PERIOD_LABELS,
  PAY_PERIODS,
  salaryUnit,
  STATE_LABELS,
  STATUS_LABELS,
} from "@/shared/lib/format";
import { appendPage, PAGE_SIZE } from "@/shared/lib/pages";
import { openPdf } from "@/shared/lib/pdf";
import { headerOptions, homeFor, tabBarOptions } from "@/shared/lib/routes";
import {
  DAY_LABELS,
  DAYS,
  formatSlots,
  parseSlot,
  PERIOD_LABELS,
  PERIODS,
  sortSlots,
  toggleSlot,
  toSlot,
} from "@/shared/lib/slots";
import { useLoad } from "@/shared/lib/useLoad";
import { usePagedLoad } from "@/shared/lib/usePagedLoad";
import {
  blankToNull,
  isValidDate,
  isValidEmail,
  isValidPhone,
  MAX_COVER_NOTE,
  MAX_CV_BYTES,
  MAX_REASON,
  normalizePhone,
  parseMoney,
  parseSkills,
  passwordProblem,
  PHONE_MESSAGE,
} from "@/shared/lib/validation";

const mockConfig: { apiUrl: string; useMocks: boolean; cacheDir: string | null } = {
  apiUrl: "https://api.test",
  useMocks: false,
  cacheDir: "file:///cache/",
};
const mockFocus: { blur: () => void; focus: () => void } = { blur: () => {}, focus: () => {} };

jest.mock("@/shared/api/client", () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.name = "ApiError";
      this.status = status;
    }
  }
  return {
    __esModule: true,
    get API_URL() {
      return mockConfig.apiUrl;
    },
    get USE_MOCKS() {
      return mockConfig.useMocks;
    },
    ApiError,
    getToken: jest.fn(),
    notifyUnauthorized: jest.fn(),
    errorMessage: (e: unknown) =>
      e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.",
  };
});

jest.mock("expo-file-system/legacy", () => ({
  __esModule: true,
  get cacheDirectory() {
    return mockConfig.cacheDir;
  },
  downloadAsync: jest.fn(),
  deleteAsync: jest.fn(),
}));

jest.mock("expo-sharing", () => ({
  __esModule: true,
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    useFocusEffect: (effect: () => undefined | (() => void)) => {
      React.useEffect(() => {
        let cleanup = effect();
        mockFocus.blur = () => {
          cleanup?.();
          cleanup = undefined;
        };
        mockFocus.focus = () => {
          cleanup = effect();
        };
        return () => cleanup?.();
      }, [effect]);
    },
  };
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("@/shared/lib/format", () => {
  test("format: shifts UTC to Vietnam time", () => {
    expect(formatDateTime("2026-11-30T16:59:00Z")).toBe("30/11/2026 23:59 (UTC+7)");
    expect(formatDate("2026-11-30T16:59:00Z")).toBe("30/11/2026");
    expect(deadlineToInput("2026-11-30T16:59:00Z")).toBe("2026-11-30");
  });

  test("format: rolls over to the next year at 17:00 UTC", () => {
    expect(formatDateTime("2026-12-31T17:00:00Z")).toBe("01/01/2027 00:00 (UTC+7)");
    expect(formatDate("2026-12-31T17:00:00Z")).toBe("01/01/2027");
    expect(deadlineToInput("2026-12-31T17:00:00Z")).toBe("2027-01-01");
  });

  test.each([null, undefined, "", "nonsense"])("format: uses fallbacks for %p", (value) => {
    expect(formatDateTime(value)).toBe("—");
    expect(formatDate(value)).toBe("—");
    expect(deadlineToInput(value)).toBe("");
  });

  test("format: builds a deadline from a trimmed date without validating it", () => {
    expect(inputToDeadline(" 2026-11-30 ")).toBe("2026-11-30T16:59:00Z");
    // The caller must run isValidDate first.
    expect(inputToDeadline("soon")).toBe("soonT16:59:00Z");
  });

  test.each([
    [0, "0 B"],
    [1023, "1023 B"],
    [1024, "1 KB"],
    [1536, "2 KB"],
    [1024 * 1024, "1.0 MB"],
    [1536000, "1.5 MB"],
  ])("format: size of %p bytes is %p", (bytes, expected) => {
    expect(formatSize(bytes)).toBe(expected);
  });

  test("format: size just below 1 MB is shown as 1024 KB", () => {
    // Looks like a defect: rounding gives "1024 KB" instead of "1.0 MB".
    expect(formatSize(1024 * 1024 - 1)).toBe("1024 KB");
  });

  test("format: salary units and pay periods", () => {
    expect(salaryUnit("HOUR")).toBe("VND/hour");
    expect(salaryUnit("MONTH")).toBe("VND/month");
    expect(PAY_PERIODS).toEqual(["MONTH", "HOUR"]);
    expect(PAY_PERIOD_LABELS).toEqual({ MONTH: "Per month", HOUR: "Per hour" });
  });

  test("format: enum labels", () => {
    expect(EMPLOYMENT_LABELS).toEqual({ PART_TIME: "Part-time", INTERNSHIP: "Internship", FULL_TIME: "Full-time" });
    expect(ARRANGEMENT_LABELS).toEqual({ ON_SITE: "On-site", REMOTE: "Remote", HYBRID: "Hybrid" });
    expect(STATE_LABELS).toEqual({ DRAFT: "Draft", PUBLISHED: "Published", CLOSED: "Closed" });
    expect(AVAILABILITY_LABELS).toEqual({ OPEN: "Open", CLOSED: "Closed", EXPIRED: "Expired", UNAVAILABLE: "Unavailable" });
    expect(STATUS_LABELS).toEqual({ PENDING: "Pending", ACCEPTED: "Accepted", REJECTED: "Rejected" });
  });
});

describe("@/shared/lib/pages", () => {
  const id = (t: { id: string }) => t.id;

  test("pages: appends new rows, skips shown ones and keeps the input unchanged", () => {
    const old = [{ id: "a" }, { id: "b" }];
    expect(appendPage(old, [{ id: "b" }, { id: "c" }], id)).toEqual([{ id: "a" }, { id: "b" }, { id: "c" }]);
    expect(old).toEqual([{ id: "a" }, { id: "b" }]);
    expect(PAGE_SIZE).toBe(20);
  });

  test("pages: handles empty lists", () => {
    expect(appendPage([], [], id)).toEqual([]);
    expect(appendPage([{ id: "a" }], [], id)).toEqual([{ id: "a" }]);
  });

  test("pages: keeps duplicates that are within the new page", () => {
    // Possible defect: only rows already in the old list are filtered out.
    expect(appendPage([], [{ id: "a" }, { id: "a" }], id)).toEqual([{ id: "a" }, { id: "a" }]);
  });
});

describe("@/shared/lib/pdf", () => {
  const download = jest.mocked(FileSystem.downloadAsync);
  const remove = jest.mocked(FileSystem.deleteAsync);
  const available = jest.mocked(Sharing.isAvailableAsync);
  const share = jest.mocked(Sharing.shareAsync);
  const uri = "file:///cache/cv.pdf";

  beforeEach(() => {
    mockConfig.apiUrl = "https://api.test";
    mockConfig.useMocks = false;
    mockConfig.cacheDir = "file:///cache/";
    download.mockReset().mockResolvedValue({ status: 200, uri } as never);
    remove.mockReset().mockResolvedValue(undefined);
    available.mockReset().mockResolvedValue(true);
    share.mockReset().mockResolvedValue(undefined);
    jest.mocked(getToken).mockReset().mockReturnValue("abc");
    jest.mocked(notifyUnauthorized).mockReset();
  });

  test("pdf: downloads with the token and shares the file", async () => {
    await expect(openPdf("/cvs/1", "cv.pdf")).resolves.toBeUndefined();
    expect(download).toHaveBeenCalledWith("https://api.test/cvs/1", uri, {
      headers: { Authorization: "Bearer abc" },
    });
    expect(share).toHaveBeenCalledWith(uri, { mimeType: "application/pdf" });
    expect(remove).not.toHaveBeenCalled();
  });

  test("pdf: sends no Authorization header when signed out", async () => {
    jest.mocked(getToken).mockReturnValue(null);
    await openPdf("/cvs/1", "cv.pdf");
    expect(download).toHaveBeenCalledWith("https://api.test/cvs/1", uri, { headers: {} });
  });

  test.each([
    ["my cv/2026?.PDF", "my cv_2026_.PDF"],
    ["resume", "resume.pdf"],
    ["../a.pdf", ".._a.pdf"],
    ["", ".pdf"],
    // Possible defect: Vietnamese letters are replaced because \w is ASCII only.
    ["H\u1ED3 s\u01A1", "H_ s_.pdf"],
  ])("pdf: saves %p as %p", async (input, expected) => {
    await openPdf("/cvs/1", input);
    expect(download.mock.calls[0][1]).toBe(`file:///cache/${expected}`);
  });

  test("pdf: uses a bare file name without a cache directory", async () => {
    mockConfig.cacheDir = null;
    await openPdf("/cvs/1", "cv.pdf");
    expect(download.mock.calls[0][1]).toBe("cv.pdf");
  });

  test("pdf: refuses to open in fake-data mode", async () => {
    mockConfig.useMocks = true;
    await expect(openPdf("/cvs/1", "cv.pdf")).rejects.toMatchObject({
      status: 0,
      message: "Opening PDFs is not available in fake-data mode.",
    });
    expect(download).not.toHaveBeenCalled();
  });

  test.each(["", "https://<your-server>"])("pdf: rejects the unconfigured API URL %p", async (url) => {
    mockConfig.apiUrl = url;
    await expect(openPdf("/cvs/1", "cv.pdf")).rejects.toMatchObject({
      status: 0,
      message: "The app is not configured: EXPO_PUBLIC_API_URL is missing or still a placeholder.",
    });
    expect(download).not.toHaveBeenCalled();
  });

  test("pdf: removes the partial file when the download fails, even if cleanup fails", async () => {
    download.mockRejectedValue(new Error("offline"));
    remove.mockRejectedValue(new Error("locked"));
    await expect(openPdf("/cvs/1", "cv.pdf")).rejects.toMatchObject({
      status: 0,
      message: "Cannot reach the server. Check your internet connection, or try again in a few minutes.",
    });
    expect(remove).toHaveBeenCalledWith(uri, { idempotent: true });
  });

  test.each([
    [401, "Your session has expired. Please sign in again.", 1],
    [403, "You are not allowed to open this CV.", 0],
    [404, "The CV could not be found.", 0],
    [502, "The server is unavailable. Try again.", 0],
    [503, "The server is unavailable. Try again.", 0],
    [504, "The server is unavailable. Try again.", 0],
    [500, "Could not open the CV (500).", 0],
    [206, "Could not open the CV (206).", 0],
  ])("pdf: HTTP %p fails with %p", async (status, message, signOuts) => {
    download.mockResolvedValue({ status, uri } as never);
    await expect(openPdf("/cvs/1", "cv.pdf")).rejects.toMatchObject({ status, message });
    expect(remove).toHaveBeenCalledWith(uri, { idempotent: true });
    expect(notifyUnauthorized).toHaveBeenCalledTimes(signOuts);
    expect(share).not.toHaveBeenCalled();
  });

  test.each(["unavailable", "check fails"])("pdf: fails when sharing is %s", async (kind) => {
    if (kind === "unavailable") available.mockResolvedValue(false);
    else available.mockRejectedValue(new Error("boom"));
    await expect(openPdf("/cvs/1", "cv.pdf")).rejects.toMatchObject({
      status: 0,
      message: "Opening files is not available on this device.",
    });
    expect(remove).toHaveBeenCalledWith(uri, { idempotent: true });
    expect(share).not.toHaveBeenCalled();
  });

  test("pdf: removes the file when the share sheet fails", async () => {
    share.mockRejectedValue(new Error("boom"));
    await expect(openPdf("/cvs/1", "cv.pdf")).rejects.toMatchObject({
      status: 0,
      message: "Could not open the CV on this device.",
    });
    expect(remove).toHaveBeenCalledWith(uri, { idempotent: true });
  });
});

describe("@/shared/lib/routes", () => {
  test.each([
    ["STUDENT", "/(student)/jobs"],
    ["RECRUITER", "/(recruiter)/jobs"],
    ["ADMINISTRATOR", "/(admin)/users"],
    [null, "/(auth)/sign-in"],
    [undefined, "/(auth)/sign-in"],
    ["GUEST", "/(auth)/sign-in"],
  ])("routes: home for %p is %p", (role, home) => {
    expect(homeFor(role as never)).toBe(home);
  });

  test("routes: header options", () => {
    expect(headerOptions).toEqual({
      headerStyle: { backgroundColor: "#FAF9FF" },
      headerTintColor: "#181D28",
      headerTitleStyle: { fontWeight: "600" },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: "#FAF9FF" },
    });
  });

  test("routes: tab bar options extend the header options", () => {
    expect(tabBarOptions).toMatchObject({
      ...headerOptions,
      tabBarActiveTintColor: "#2458A5",
      tabBarInactiveTintColor: "#596579",
      tabBarStyle: { backgroundColor: "#FFFFFF", borderTopColor: "#D4DBE8", minHeight: 56 },
      tabBarLabelStyle: { fontSize: 12, fontWeight: "500", marginBottom: 6 },
      tabBarIconStyle: { display: "none" },
    });
  });
});

describe("@/shared/lib/slots", () => {
  test("slots: days, periods and labels", () => {
    expect(DAYS).toEqual(["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]);
    expect(PERIODS).toEqual(["MORNING", "AFTERNOON", "EVENING"]);
    expect(DAY_LABELS.SUN).toBe("Sun");
    expect(PERIOD_LABELS.EVENING).toBe("Evening");
  });

  test("slots: builds and parses a slot", () => {
    expect(toSlot("SAT", "MORNING")).toBe("SAT_MORNING");
    expect(parseSlot("SAT_MORNING")).toEqual({ day: "SAT", period: "MORNING" });
  });

  test.each(["", "SAT", "SAT_MORNING_X", "XYZ_MORNING", "SAT_NIGHT", "sat_morning"])(
    "slots: rejects %p",
    (slot) => {
      expect(parseSlot(slot)).toBeNull();
    },
  );

  test("slots: sorts, removes duplicates and drops invalid values", () => {
    const input = ["SUN_EVENING", "MON_EVENING", "bad", "MON_MORNING", "SUN_EVENING"];
    expect(sortSlots(input)).toEqual(["MON_MORNING", "MON_EVENING", "SUN_EVENING"]);
    expect(sortSlots([])).toEqual([]);
  });

  test("slots: toggles a slot on and off", () => {
    expect(toggleSlot(["SUN_MORNING"], "MON_MORNING")).toEqual(["MON_MORNING", "SUN_MORNING"]);
    expect(toggleSlot(["MON_MORNING", "SUN_MORNING"], "MON_MORNING")).toEqual(["SUN_MORNING"]);
    expect(toggleSlot([], "bad")).toEqual([]);
  });

  test("slots: formats a list in week order", () => {
    expect(formatSlots(["SUN_AFTERNOON", "SAT_MORNING"])).toBe("Sat morning, Sun afternoon");
    expect(formatSlots(["bad"])).toBe("");
    expect(formatSlots([])).toBe("");
  });
});

describe("@/shared/lib/useLoad", () => {
  test("useLoad: is loading, then returns the data", async () => {
    const d = deferred<string>();
    const { result } = await renderHook(() => useLoad(() => d.promise));
    expect(result.current).toMatchObject({ data: null, error: null, loading: true });
    await act(async () => d.resolve("ok"));
    expect(result.current).toMatchObject({ data: "ok", error: null, loading: false });
  });

  test("useLoad: turns a rejection into an error and recovers on reload", async () => {
    const fn = jest.fn<Promise<string>, []>().mockRejectedValueOnce(new Error("boom")).mockResolvedValue("ok");
    const { result } = await renderHook(() => useLoad(fn));
    expect(result.current).toMatchObject({ data: null, error: "boom", loading: false });
    await act(async () => result.current.reload());
    expect(result.current).toMatchObject({ data: "ok", error: null, loading: false });
  });

  test("useLoad: catches a synchronous throw of a non-Error", async () => {
    const fn = (): Promise<string> => {
      throw "bad";
    };
    const { result } = await renderHook(() => useLoad(fn));
    expect(result.current.error).toBe("Something went wrong. Please try again.");
    expect(result.current.loading).toBe(false);
  });

  test("useLoad: keeps the old data when a reload fails", async () => {
    const fn = jest.fn<Promise<string>, []>().mockResolvedValueOnce("old").mockRejectedValue(new Error("down"));
    const { result } = await renderHook(() => useLoad(fn));
    await act(async () => result.current.reload());
    expect(result.current).toMatchObject({ data: "old", error: "down", loading: false });
  });

  test("useLoad: a slow old response does not overwrite a newer one", async () => {
    const slow = deferred<string>();
    const fn = jest.fn<Promise<string>, []>().mockReturnValueOnce(slow.promise).mockResolvedValue("new");
    const { result } = await renderHook(() => useLoad(fn));
    await act(async () => result.current.reload());
    await act(async () => slow.resolve("old"));
    expect(result.current).toMatchObject({ data: "new", loading: false });
  });

  test("useLoad: ignores a response after blur and loads again on focus", async () => {
    const slow = deferred<string>();
    const fn = jest.fn<Promise<string>, []>().mockReturnValueOnce(slow.promise).mockResolvedValue("again");
    const { result } = await renderHook(() => useLoad(fn));
    await act(async () => mockFocus.blur());
    await act(async () => slow.reject(new Error("late")));
    // loading stays true while the screen is blurred; the next focus reloads.
    expect(result.current).toMatchObject({ data: null, error: null, loading: true });
    await act(async () => mockFocus.focus());
    expect(result.current).toMatchObject({ data: "again", loading: false });
    expect(fn).toHaveBeenCalledTimes(2);
  });
});

describe("@/shared/lib/usePagedLoad", () => {
  type Row = { id: string };
  const rows = (start: number, count: number): Row[] =>
    Array.from({ length: count }, (_, i) => ({ id: `r${start + i}` }));
  const id = (r: Row) => r.id;
  const pagedLoad = () =>
    jest.fn<Promise<Row[]>, [number]>(async (page) => (page === 0 ? rows(0, 20) : rows(20, 5)));

  test("usePagedLoad: a short first page has no more", async () => {
    const load = jest.fn<Promise<Row[]>, [number]>().mockResolvedValue(rows(0, 3));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    expect(result.current).toMatchObject({ data: rows(0, 3), hasMore: false, loading: false, error: null });
    expect(load.mock.calls).toEqual([[0]]);
  });

  test("usePagedLoad: a failed first load has no data", async () => {
    const load = jest.fn<Promise<Row[]>, [number]>().mockRejectedValue(new Error("down"));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    expect(result.current).toMatchObject({ data: null, hasMore: false, error: "down" });
  });

  test("usePagedLoad: loadMore does nothing before the first page arrives", async () => {
    const d = deferred<Row[]>();
    const load = jest.fn<Promise<Row[]>, [number]>().mockReturnValue(d.promise);
    const { result } = await renderHook(() => usePagedLoad(load, id));
    await act(async () => result.current.loadMore());
    expect(load).toHaveBeenCalledTimes(1);
    expect(result.current.data).toBeNull();
  });

  test("usePagedLoad: loadMore appends the next page without repeated rows", async () => {
    const load = jest.fn<Promise<Row[]>, [number]>(async (p) => (p === 0 ? rows(0, 20) : rows(19, 3)));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    expect(result.current.hasMore).toBe(true);
    await act(async () => result.current.loadMore());
    expect(result.current.data).toEqual(rows(0, 22));
    expect(result.current.hasMore).toBe(false);
  });

  test("usePagedLoad: ignores a second loadMore while one is running", async () => {
    const d = deferred<Row[]>();
    const load = jest.fn<Promise<Row[]>, [number]>().mockResolvedValueOnce(rows(0, 20)).mockReturnValue(d.promise);
    const { result } = await renderHook(() => usePagedLoad(load, id));
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.loadMore();
    });
    expect(result.current.loadingMore).toBe(true);
    await act(async () => result.current.loadMore());
    expect(load).toHaveBeenCalledTimes(2);
    await act(async () => {
      d.resolve([]);
      await pending;
    });
    expect(result.current).toMatchObject({ data: rows(0, 20), loadingMore: false, hasMore: false });
  });

  test("usePagedLoad: a failed loadMore keeps the rows and can be retried", async () => {
    const load = jest
      .fn<Promise<Row[]>, [number]>()
      .mockResolvedValueOnce(rows(0, 20))
      .mockRejectedValueOnce(new Error("no network"))
      .mockResolvedValue(rows(20, 1));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    await act(async () => result.current.loadMore());
    expect(result.current).toMatchObject({ data: rows(0, 20), moreError: "no network", loadingMore: false, error: null });
    await act(async () => result.current.loadMore());
    expect(result.current).toMatchObject({ data: rows(0, 21), moreError: null });
    expect(load.mock.calls).toEqual([[0], [1], [1]]);
  });

  test("usePagedLoad: reload fetches all shown pages again", async () => {
    const load = pagedLoad();
    const { result } = await renderHook(() => usePagedLoad(load, id));
    await act(async () => result.current.loadMore());
    load.mockClear();
    await act(async () => result.current.reload());
    expect(load.mock.calls).toEqual([[0], [1]]);
    expect(result.current.data).toEqual(rows(0, 25));
  });

  test("usePagedLoad: reload stops at the first short page", async () => {
    const load = pagedLoad();
    const { result } = await renderHook(() => usePagedLoad(load, id));
    await act(async () => result.current.loadMore());
    load.mockClear();
    load.mockResolvedValue(rows(0, 2));
    await act(async () => result.current.reload());
    expect(load.mock.calls).toEqual([[0]]);
    expect(result.current).toMatchObject({ data: rows(0, 2), hasMore: false });
  });

  test("usePagedLoad: reset goes back to the first page", async () => {
    const load = pagedLoad();
    const { result } = await renderHook(() => usePagedLoad(load, id));
    await act(async () => result.current.loadMore());
    load.mockClear();
    await act(async () => result.current.reset());
    expect(load.mock.calls).toEqual([[0]]);
    expect(result.current).toMatchObject({ data: rows(0, 20), hasMore: true });
  });

  test.each(["response", "error"])("usePagedLoad: drops a late loadMore %s after reset", async (kind) => {
    const d = deferred<Row[]>();
    const load = jest
      .fn<Promise<Row[]>, [number]>()
      .mockResolvedValueOnce(rows(0, 20))
      .mockReturnValueOnce(d.promise)
      .mockResolvedValue(rows(100, 20));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.loadMore();
    });
    await act(async () => result.current.reset());
    await act(async () => {
      if (kind === "response") d.resolve(rows(20, 5));
      else d.reject(new Error("late"));
      await pending;
    });
    expect(result.current).toMatchObject({ data: rows(100, 20), moreError: null, loadingMore: false });
  });

  test("usePagedLoad: a reload during loadMore makes the next loadMore skip a page", async () => {
    const d = deferred<Row[]>();
    const load = jest
      .fn<Promise<Row[]>, [number]>()
      .mockResolvedValueOnce(rows(0, 20))
      .mockReturnValueOnce(d.promise)
      .mockResolvedValue(rows(0, 20));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    let pending!: Promise<void>;
    await act(async () => {
      pending = result.current.loadMore();
    });
    await act(async () => result.current.reload());
    await act(async () => {
      d.resolve(rows(20, 20));
      await pending;
    });
    expect(result.current.data).toEqual(rows(0, 20));
    await act(async () => result.current.loadMore());
    // Defect: page 1 was never shown, but page 2 is requested.
    expect(load).toHaveBeenLastCalledWith(2);
  });

  test("usePagedLoad: loadMore still requests when hasMore is false", async () => {
    const load = jest.fn<Promise<Row[]>, [number]>(async (p) => (p === 0 ? rows(0, 1) : []));
    const { result } = await renderHook(() => usePagedLoad(load, id));
    await act(async () => result.current.loadMore());
    // Possible defect: the hook relies on the screen to check hasMore.
    expect(load).toHaveBeenLastCalledWith(1);
    expect(result.current.data).toEqual(rows(0, 1));
  });
});

describe("@/shared/lib/validation", () => {
  test("validation: limits and phone message", () => {
    expect([MAX_COVER_NOTE, MAX_CV_BYTES, MAX_REASON]).toEqual([1000, 10485760, 500]);
    expect(PHONE_MESSAGE).toBe("Phone must be 0 followed by 9 digits, or +84 followed by 9 digits.");
  });

  test.each([
    ["a@b.co", true],
    ["  a@b.co  ", true],
    ["a@b", false],
    ["a b@c.co", false],
    ["a@@b.co", false],
    ["", false],
  ])("validation: email %p is valid: %p", (value, expected) => {
    expect(isValidEmail(value)).toBe(expected);
  });

  test.each([
    ["", "Password is required"],
    ["        ", "Password is required"],
    ["a".repeat(7), "Password must be 8 to 72 characters"],
    ["a".repeat(8), null],
    ["a".repeat(72), null],
    ["a".repeat(73), "Password must be 8 to 72 characters"],
  ])("validation: password %p gives %p", (value, expected) => {
    expect(passwordProblem(value)).toBe(expected);
  });

  test("validation: normalizes phone separators", () => {
    expect(normalizePhone("(090) 123-45.67")).toBe("0901234567");
  });

  test.each([
    ["0901234567", true],
    ["+84 901 234 567", true],
    ["090123456", false],
    ["09012345678", false],
    ["84901234567", false],
    ["09012345ab", false],
  ])("validation: phone %p is valid: %p", (value, expected) => {
    expect(isValidPhone(value)).toBe(expected);
  });

  test.each([
    ["2028-02-29", true],
    [" 2026-12-31 ", true],
    ["2026-02-29", false],
    ["2026-13-01", false],
    ["2026-00-10", false],
    ["2026-1-01", false],
    ["", false],
  ])("validation: date %p is valid: %p", (value, expected) => {
    expect(isValidDate(value)).toBe(expected);
  });

  test.each([
    ["", undefined],
    ["   ", undefined],
    ["0", 0],
    ["1500000", 1500000],
    ["1.500.000", 1500000],
    ["1,500,000", 1500000],
    ["1 500 000", 1500000],
    ["1.5", NaN],
    ["2,5", NaN],
    ["-1", NaN],
    ["abc", NaN],
    // Possible defect: mixed thousands separators are accepted.
    ["1.500,000", 1500000],
  ])("validation: money %p parses to %p", (value, expected) => {
    expect(parseMoney(value)).toBe(expected);
  });

  test("validation: parses skills without blanks or case duplicates", () => {
    expect(parseSkills("React, sql , react,, SQL")).toEqual(["React", "sql"]);
    expect(parseSkills("")).toEqual([]);
  });

  test("validation: blank text becomes null", () => {
    expect(blankToNull("  hi ")).toBe("hi");
    expect(blankToNull("   ")).toBeNull();
    expect(blankToNull("")).toBeNull();
  });
});
