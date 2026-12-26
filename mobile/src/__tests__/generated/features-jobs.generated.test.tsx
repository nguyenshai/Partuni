import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Alert, type AlertButton } from "react-native";

import { getJob, searchJobs } from "@/features/jobs/api";
import { EMPTY_FILTERS, toSearchParams } from "@/features/jobs/filterForm";
import { useJobDetails } from "@/features/jobs/hooks/useJobDetails";
import { useJobsList } from "@/features/jobs/hooks/useJobsList";
import JobDetailsScreen from "@/features/jobs/screens/JobDetailsScreen";
import JobsListScreen from "@/features/jobs/screens/JobsListScreen";
import type { JobSearchParams } from "@/features/jobs/types";
import { ApiError, request } from "@/shared/api/client";
import type { JobDetail } from "@/shared/types/api";

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: { push: jest.fn() },
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
    Stack: { Screen: ({ options }: { options?: { headerRight?: () => unknown } }) => options?.headerRight?.() ?? null },
  };
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

const mockSignOut = jest.fn();
jest.mock("@/features/auth/context/AuthContext", () => ({
  useAuth: () => ({ signOut: mockSignOut }),
}));

jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: jest.fn(),
}));

const mockRequest = request as unknown as jest.Mock;
const mockParams = useLocalSearchParams as unknown as jest.Mock;
const mockPush = router.push as unknown as jest.Mock;

function makeJob(overrides: Partial<JobDetail> = {}): JobDetail {
  return {
    id: "j1",
    title: "Barista",
    companyName: "Cafe Co",
    city: "Hanoi",
    employmentType: "PART_TIME",
    workArrangement: "ON_SITE",
    salary: "30.000 VND/hour",
    salaryMin: 30000,
    salaryMax: 30000,
    payPeriod: "HOUR",
    deadline: "2099-11-30T16:59:00Z",
    postedAt: "2026-01-01T00:00:00Z",
    skills: ["English"],
    companyVerified: true,
    companyIndustry: "Food",
    description: "Make coffee",
    requirements: "Be friendly",
    schedule: "Weekends",
    slots: ["SUN_AFTERNOON", "SAT_MORNING"],
    state: "PUBLISHED",
    visibility: "VISIBLE",
    acceptingApplications: true,
    myApplicationId: null,
    ...overrides,
  };
}

const makeJobs = (count: number, from = 0) =>
  Array.from({ length: count }, (_, i) => makeJob({ id: `j${from + i}`, title: `Job ${from + i}` }));

const lastQuery = () => mockRequest.mock.calls[mockRequest.mock.calls.length - 1][1].query;

const never = () => new Promise(() => {});

beforeEach(() => {
  jest.clearAllMocks();
  mockRequest.mockReset();
  mockRequest.mockResolvedValue([]);
  mockParams.mockReturnValue({ id: "j1" });
  mockSignOut.mockReset();
  mockSignOut.mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("@/features/jobs/api", () => {
  test("api searchJobs sends every criterion with the page and page size", async () => {
    const jobs = makeJobs(1);
    mockRequest.mockResolvedValue(jobs);
    const params: JobSearchParams = {
      keyword: "coffee",
      city: "Hanoi",
      salaryMin: 0,
      salaryMax: 5,
      payPeriod: "HOUR",
      slots: "SAT_MORNING",
      skills: "English",
    };
    await expect(searchJobs(params, 0)).resolves.toBe(jobs);
    expect(mockRequest).toHaveBeenCalledWith("/jobs", { query: { ...params, page: 0, size: 20 } });
  });

  test("api searchJobs without a page leaves page and size undefined", async () => {
    await searchJobs({});
    expect(lastQuery().page).toBeUndefined();
    expect(lastQuery().size).toBeUndefined();
  });

  test("api searchJobs passes on a server error", async () => {
    const error = new ApiError(400, "salaryMin > salaryMax");
    mockRequest.mockRejectedValue(error);
    await expect(searchJobs({ salaryMin: 2, salaryMax: 1 })).rejects.toBe(error);
  });

  test("api getJob encodes the id", async () => {
    const job = makeJob();
    mockRequest.mockResolvedValue(job);
    await expect(getJob("a/b ?")).resolves.toBe(job);
    expect(mockRequest).toHaveBeenCalledWith("/jobs/a%2Fb%20%3F");
  });

  test("api getJob passes on a 404", async () => {
    mockRequest.mockRejectedValue(new ApiError(404, "Not found."));
    await expect(getJob("missing")).rejects.toMatchObject({ status: 404, message: "Not found." });
  });

  test("api getJob throws for an id that cannot be encoded", () => {
    expect(() => getJob("\uD800")).toThrow(URIError);
    expect(mockRequest).not.toHaveBeenCalled();
  });
});

describe("@/features/jobs/filterForm", () => {
  test("filterForm has empty monthly defaults", () => {
    expect(EMPTY_FILTERS).toEqual({ city: "", salaryMin: "", salaryMax: "", payPeriod: "MONTH", skills: "", slots: [] });
  });

  test("filterForm returns nothing for blank input", () => {
    expect(toSearchParams("   ", { ...EMPTY_FILTERS, city: "  ", skills: " , ," })).toEqual({ params: {}, chips: [], errors: {} });
  });

  test("filterForm builds trimmed params and chips", () => {
    const result = toSearchParams("  coffee ", {
      city: " Hanoi ",
      salaryMin: "1.500.000",
      salaryMax: "2,000,000",
      payPeriod: "MONTH",
      skills: "Excel, english , excel",
      slots: ["SUN_EVENING", "bad", "MON_MORNING", "SUN_EVENING"],
    });
    expect(result.params).toEqual({
      keyword: "coffee",
      city: "Hanoi",
      salaryMin: 1500000,
      salaryMax: 2000000,
      skills: "Excel,english",
      slots: "MON_MORNING,SUN_EVENING",
    });
    // The monthly chips say "VND", while the field labels say "VND/month".
    expect(result.chips).toEqual([
      "City: Hanoi",
      "From 1.500.000 VND",
      "Up to 2.000.000 VND",
      "Skills: Excel, english",
      "Times: 2 selected",
    ]);
    expect(result.errors).toEqual({});
  });

  test("filterForm accepts zero and equal bounds", () => {
    const result = toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "0", salaryMax: "0" });
    expect(result.params).toEqual({ salaryMin: 0, salaryMax: 0 });
    expect(result.errors).toEqual({});
  });

  test("filterForm sends the hourly period only with a salary bound", () => {
    expect(toSearchParams("", { ...EMPTY_FILTERS, payPeriod: "HOUR" }).params).toEqual({});
    const result = toSearchParams("", { ...EMPTY_FILTERS, payPeriod: "HOUR", salaryMin: "5" });
    expect(result.params).toEqual({ salaryMin: 5, payPeriod: "HOUR" });
    expect(result.chips).toEqual(["From 5 VND/hour"]);
  });

  test("filterForm rejects decimal and negative amounts", () => {
    expect(toSearchParams("coffee", { ...EMPTY_FILTERS, salaryMin: "1.5", salaryMax: "-1" })).toEqual({
      params: {},
      chips: [],
      errors: { salaryMin: "Enter a whole number of VND", salaryMax: "Enter a whole number of VND" },
    });
  });

  test("filterForm rejects a minimum one above the maximum", () => {
    expect(toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "11", salaryMax: "10" }).errors).toEqual({
      salaryMax: "Maximum must be greater than or equal to minimum",
    });
  });
});

describe("@/features/jobs/hooks/useJobDetails", () => {
  test("useJobDetails loads the job named in the route", async () => {
    const job = makeJob();
    mockRequest.mockResolvedValue(job);
    const { result } = await renderHook(() => useJobDetails());
    await waitFor(() => expect(result.current.job.loading).toBe(false));
    expect(result.current.job.data).toEqual(job);
    expect(result.current.job.error).toBeNull();
    expect(mockRequest).toHaveBeenCalledWith("/jobs/j1");
  });

  test("useJobDetails reports the server message", async () => {
    mockRequest.mockRejectedValue(new ApiError(404, "Not found."));
    const { result } = await renderHook(() => useJobDetails());
    await waitFor(() => expect(result.current.job.error).toBe("Not found."));
    expect(result.current.job.data).toBeNull();
  });

  test("useJobDetails requests the text 'undefined' when the route has no id", async () => {
    // Likely defect: a missing id is turned into "undefined" and still requested.
    mockParams.mockReturnValue({});
    const { result } = await renderHook(() => useJobDetails());
    await waitFor(() => expect(result.current.job.loading).toBe(false));
    expect(mockRequest).toHaveBeenCalledWith("/jobs/undefined");
  });
});

describe("@/features/jobs/hooks/useJobsList", () => {
  async function setup() {
    const hook = await renderHook(() => useJobsList());
    await waitFor(() => expect(hook.result.current.jobs.loading).toBe(false));
    return hook;
  }

  test("useJobsList loads the first page without criteria", async () => {
    const { result } = await setup();
    expect(result.current.jobs.data).toEqual([]);
    expect(result.current.showFilters).toBe(false);
    expect(result.current.activeFilters).toEqual([]);
    expect(lastQuery()).toMatchObject({ page: 0, size: 20 });
    expect(lastQuery().keyword).toBeUndefined();
  });

  test("useJobsList searches with the trimmed keyword", async () => {
    const { result } = await setup();
    await act(async () => result.current.setKeyword(" coffee "));
    await act(async () => result.current.search());
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(2));
    expect(lastQuery().keyword).toBe("coffee");
  });

  test("useJobsList applies the draft only on Apply", async () => {
    const { result } = await setup();
    await act(async () => result.current.openFilters());
    await act(async () => result.current.setFilter("city")("Hue"));
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.applyFilters());
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(2));
    expect(result.current.showFilters).toBe(false);
    expect(result.current.activeFilters).toEqual(["City: Hue"]);
    expect(lastQuery().city).toBe("Hue");
  });

  test("useJobsList discards an unapplied draft when the sheet is reopened", async () => {
    const { result } = await setup();
    await act(async () => result.current.openFilters());
    await act(async () => result.current.setFilter("city")("Hue"));
    await act(async () => result.current.closeFilters());
    expect(result.current.showFilters).toBe(false);
    await act(async () => result.current.openFilters());
    expect(result.current.draft).toEqual(EMPTY_FILTERS);
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  test("useJobsList keeps the sheet open on invalid input", async () => {
    const { result } = await setup();
    await act(async () => result.current.openFilters());
    await act(async () => result.current.setFilter("salaryMin")("abc"));
    await act(async () => result.current.applyFilters());
    expect(result.current.showFilters).toBe(true);
    expect(result.current.filterErrors).toEqual({ salaryMin: "Enter a whole number of VND" });
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.openFilters());
    expect(result.current.filterErrors).toEqual({});
  });

  test("useJobsList clears filters but keeps the keyword", async () => {
    const { result } = await setup();
    await act(async () => result.current.setKeyword("tea"));
    await act(async () => result.current.setFilter("city")("Hue"));
    await act(async () => result.current.applyFilters());
    await waitFor(() => expect(result.current.jobs.loading).toBe(false));
    await act(async () => result.current.clearFilters());
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(3));
    expect(result.current.draft).toEqual(EMPTY_FILTERS);
    expect(result.current.activeFilters).toEqual([]);
    expect(lastQuery().city).toBeUndefined();
    expect(lastQuery().keyword).toBe("tea");
  });

  test("useJobsList appends the next page without repeating rows", async () => {
    mockRequest.mockResolvedValueOnce(makeJobs(20)).mockResolvedValueOnce(makeJobs(2, 19));
    const { result } = await setup();
    expect(result.current.jobs.hasMore).toBe(true);
    await act(async () => {
      await result.current.jobs.loadMore();
    });
    expect(result.current.jobs.data).toHaveLength(21);
    expect(result.current.jobs.hasMore).toBe(false);
    expect(lastQuery().page).toBe(1);
  });
});

describe("@/features/jobs/screens/JobDetailsScreen", () => {
  async function show(overrides: Partial<JobDetail> = {}) {
    mockRequest.mockResolvedValue(makeJob(overrides));
    await render(<JobDetailsScreen />);
    await waitFor(() => expect(screen.getByText("About this role")).toBeTruthy());
  }

  test("JobDetailsScreen shows a spinner during the first load", async () => {
    mockRequest.mockImplementation(never);
    await render(<JobDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(screen.queryByTestId("jobDetail.applyButton")).toBeNull();
  });

  test("JobDetailsScreen shows the error and retries", async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(404, "Not found.")).mockResolvedValue(makeJob());
    await render(<JobDetailsScreen />);
    await waitFor(() => expect(screen.getByText("Not found.")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("jobDetail.retryButton"));
    await waitFor(() => expect(screen.getByText("Barista")).toBeTruthy());
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });

  test("JobDetailsScreen shows a fallback message for an empty response", async () => {
    mockRequest.mockResolvedValue(null);
    await render(<JobDetailsScreen />);
    await waitFor(() => expect(screen.getByText("This job could not be loaded.")).toBeTruthy());
  });

  test("JobDetailsScreen shows the details and opens the apply screen", async () => {
    await show();
    expect(screen.getByText("Cafe Co · Hanoi")).toBeTruthy();
    expect(screen.getByText("Verified company")).toBeTruthy();
    expect(screen.getByText("Part-time")).toBeTruthy();
    expect(screen.getByText("On-site")).toBeTruthy();
    expect(screen.getByText("Sat morning, Sun afternoon")).toBeTruthy();
    expect(screen.getByText("Food")).toBeTruthy();
    expect(screen.getByText("Be friendly")).toBeTruthy();
    expect(screen.getByText("English")).toBeTruthy();
    expect(screen.getByText("Published · Accepting applications")).toBeTruthy();
    expect(screen.getByText("Apply by 30/11/2099 23:59 (UTC+7)")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("jobDetail.applyButton"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/(student)/jobs/[id]/apply", params: { id: "j1" } });
  });

  test("JobDetailsScreen handles missing optional values", async () => {
    await show({
      title: null,
      companyName: null,
      companyVerified: false,
      employmentType: null,
      workArrangement: null,
      salary: null,
      deadline: null,
      description: null,
      requirements: null,
      companyIndustry: null,
      skills: [],
      slots: undefined as unknown as string[],
    });
    expect(screen.getByText("Untitled job")).toBeTruthy();
    expect(screen.getByText("Not specified")).toBeTruthy();
    expect(screen.getByText("Apply by —")).toBeTruthy();
    expect(screen.queryByText("Verified company")).toBeNull();
    expect(screen.queryByText("Working times")).toBeNull();
    expect(screen.queryByText("Industry")).toBeNull();
    expect(screen.queryByText("Requirements")).toBeNull();
    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  test("JobDetailsScreen links to an existing application even when closed", async () => {
    await show({ myApplicationId: "a9", state: "CLOSED", acceptingApplications: false });
    expect(screen.getByText("You have already applied to this job.")).toBeTruthy();
    expect(screen.queryByTestId("jobDetail.applyButton")).toBeNull();
    await fireEvent.press(screen.getByTestId("jobDetail.viewApplicationButton"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/(student)/applications/[id]", params: { id: "a9" } });
  });

  test.each<[string, Partial<JobDetail>, string, string | null]>([
    ["closed", { state: "CLOSED", deadline: "2000-01-01T00:00:00Z" }, "This job is closed and no longer accepts applications.", "Closed"],
    ["hidden", { visibility: "HIDDEN" }, "This job is currently unavailable.", "Unavailable"],
    ["expired", { deadline: "2000-01-01T00:00:00Z" }, "The application deadline has passed.", "Expired"],
    ["other", {}, "This job is not accepting applications.", null],
  ])("JobDetailsScreen disables Apply for a %s job", async (_name, overrides, reason, badge) => {
    await show({ ...overrides, acceptingApplications: false });
    expect(screen.getByText(reason)).toBeTruthy();
    if (badge) expect(screen.getByText(badge)).toBeTruthy();
    if (overrides.state === "CLOSED") expect(screen.queryByText("Expired")).toBeNull();
    expect(screen.getByTestId("jobDetail.applyButton")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("jobDetail.applyButton"));
    expect(mockPush).not.toHaveBeenCalled();
  });

  test("JobDetailsScreen treats a deadline equal to now as expired", async () => {
    const deadline = "2030-01-01T00:00:00Z";
    jest.spyOn(Date, "now").mockReturnValue(Date.parse(deadline));
    await show({ deadline, acceptingApplications: false });
    expect(screen.getByText("Expired")).toBeTruthy();
    expect(screen.getByText("The application deadline has passed.")).toBeTruthy();
  });

  test("JobDetailsScreen is not expired one millisecond before the deadline", async () => {
    const deadline = "2030-01-01T00:00:00Z";
    jest.spyOn(Date, "now").mockReturnValue(Date.parse(deadline) - 1);
    await show({ deadline });
    expect(screen.queryByText("Expired")).toBeNull();
  });

  test("JobDetailsScreen trusts the server flag over a passed deadline", async () => {
    // Possible defect: the Expired badge and an enabled Apply button can appear together.
    await show({ deadline: "2000-01-01T00:00:00Z", acceptingApplications: true });
    expect(screen.getByText("Expired")).toBeTruthy();
    expect(screen.getByTestId("jobDetail.applyButton")).not.toBeDisabled();
  });
});

describe("@/features/jobs/screens/JobsListScreen", () => {
  async function show() {
    await render(<JobsListScreen />);
    await waitFor(() => expect(screen.queryByText("Loading jobs…")).toBeNull());
  }

  test("JobsListScreen shows the loading state and disables search and clear", async () => {
    mockRequest.mockImplementation(never);
    await render(<JobsListScreen />);
    expect(screen.getByText("Loading jobs…")).toBeTruthy();
    expect(screen.getByTestId("jobs.searchButton")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("jobs.filtersToggle"));
    expect(screen.getByTestId("jobs.clearFiltersButton")).toBeDisabled();
  });

  test("JobsListScreen shows the empty message", async () => {
    await show();
    expect(screen.getByText("No open jobs match your search.")).toBeTruthy();
    expect(screen.queryByTestId("jobs.loadMoreButton")).toBeNull();
  });

  test("JobsListScreen shows a job card and opens it", async () => {
    mockRequest.mockResolvedValue([makeJob()]);
    await show();
    expect(screen.getByText("Barista")).toBeTruthy();
    expect(screen.getByText("Cafe Co")).toBeTruthy();
    expect(screen.getByText("Verified company")).toBeTruthy();
    expect(screen.getByText("Hanoi · Part-time · On-site")).toBeTruthy();
    expect(screen.getByText("30.000 VND/hour")).toBeTruthy();
    expect(screen.getByText("Deadline: 30/11/2099 23:59 (UTC+7)")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("jobs.item.j1"));
    expect(mockPush).toHaveBeenCalledWith({ pathname: "/(student)/jobs/[id]", params: { id: "j1" } });
  });

  test("JobsListScreen shows fallbacks for a job with missing values", async () => {
    mockRequest.mockResolvedValue([
      makeJob({ title: null, companyName: null, companyVerified: false, salary: null, deadline: null }),
    ]);
    await show();
    expect(screen.getByText("Untitled job")).toBeTruthy();
    expect(screen.getByText("Deadline: —")).toBeTruthy();
    expect(screen.queryByText("Verified company")).toBeNull();
    expect(screen.queryByText("30.000 VND/hour")).toBeNull();
  });

  test("JobsListScreen shows a load error instead of the empty message and retries", async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(503, "The server is unavailable. Try again."));
    await show();
    expect(screen.getByText("The server is unavailable. Try again.")).toBeTruthy();
    expect(screen.queryByText("No open jobs match your search.")).toBeNull();
    await fireEvent.press(screen.getByTestId("jobs.retryButton"));
    await waitFor(() => expect(screen.getByText("No open jobs match your search.")).toBeTruthy());
  });

  test("JobsListScreen searches when the keyword is submitted", async () => {
    await show();
    await fireEvent.changeText(screen.getByTestId("jobs.keyword"), "coffee");
    await fireEvent(screen.getByTestId("jobs.keyword"), "submitEditing");
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(2));
    expect(lastQuery().keyword).toBe("coffee");
  });

  test("JobsListScreen searches when Search is pressed", async () => {
    await show();
    await fireEvent.changeText(screen.getByTestId("jobs.keyword"), "tea");
    await fireEvent.press(screen.getByTestId("jobs.searchButton"));
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(2));
    expect(lastQuery().keyword).toBe("tea");
  });

  test("JobsListScreen applies filters and shows chips", async () => {
    await show();
    await fireEvent.press(screen.getByTestId("jobs.filtersToggle"));
    expect(screen.getByText("Salary min (VND/month)")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("jobs.filterPayPeriod.HOUR"));
    expect(screen.getByText("Salary min (VND/hour)")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("jobs.city"), "Hue");
    await fireEvent.changeText(screen.getByTestId("jobs.salaryMin"), "5");
    await fireEvent.changeText(screen.getByTestId("jobs.salaryMax"), "9");
    await fireEvent.changeText(screen.getByTestId("jobs.skills"), "Excel");
    await fireEvent.press(screen.getByTestId("jobs.filterSlots.SAT_MORNING"));
    await fireEvent.press(screen.getByTestId("jobs.applyFiltersButton"));
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(2));
    expect(lastQuery()).toMatchObject({
      city: "Hue",
      salaryMin: 5,
      salaryMax: 9,
      payPeriod: "HOUR",
      skills: "Excel",
      slots: "SAT_MORNING",
    });
    expect(screen.getByText("City: Hue")).toBeTruthy();
    expect(screen.getByText("Times: 1 selected")).toBeTruthy();
    expect(screen.queryByTestId("jobs.city")).toBeNull();
  });

  test("JobsListScreen shows a filter error and closes the sheet from the backdrop", async () => {
    await show();
    await fireEvent.press(screen.getByTestId("jobs.filtersToggle"));
    await fireEvent.changeText(screen.getByTestId("jobs.salaryMax"), "1.5");
    await fireEvent.press(screen.getByTestId("jobs.applyFiltersButton"));
    expect(screen.getByText("Enter a whole number of VND")).toBeTruthy();
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(screen.queryByTestId("jobs.salaryMax")).toBeNull();
  });

  test("JobsListScreen clears all filters", async () => {
    await show();
    await fireEvent.press(screen.getByTestId("jobs.filtersToggle"));
    await fireEvent.changeText(screen.getByTestId("jobs.city"), "Hue");
    await fireEvent.press(screen.getByTestId("jobs.applyFiltersButton"));
    await waitFor(() => expect(screen.queryByText("Loading jobs…")).toBeNull());
    await fireEvent.press(screen.getByTestId("jobs.filtersToggle"));
    await fireEvent.press(screen.getByTestId("jobs.clearFiltersButton"));
    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(3));
    expect(screen.queryByText("City: Hue")).toBeNull();
    expect(lastQuery().city).toBeUndefined();
  });

  test("JobsListScreen loads more jobs", async () => {
    mockRequest.mockResolvedValueOnce(makeJobs(20)).mockResolvedValueOnce(makeJobs(1, 20));
    await show();
    await fireEvent.press(screen.getByTestId("jobs.loadMoreButton"));
    await waitFor(() => expect(screen.getByText("Job 20")).toBeTruthy());
    expect(screen.queryByTestId("jobs.loadMoreButton")).toBeNull();
  });

  test("JobsListScreen keeps the rows when loading more fails", async () => {
    mockRequest.mockResolvedValueOnce(makeJobs(20)).mockRejectedValueOnce(new Error("Page failed"));
    await show();
    await fireEvent.press(screen.getByTestId("jobs.loadMoreButton"));
    await waitFor(() => expect(screen.getByText("Page failed")).toBeTruthy());
    expect(screen.getByText("Job 0")).toBeTruthy();
    expect(screen.getByTestId("jobs.loadMoreButton")).toBeTruthy();
  });

  test("JobsListScreen opens My CVs from the header", async () => {
    await show();
    await fireEvent.press(screen.getByTestId("jobs.cvsButton"));
    expect(mockPush).toHaveBeenCalledWith("/(student)/cvs");
  });

  test("JobsListScreen signs out after confirmation even if sign-out fails", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    mockSignOut.mockRejectedValue(new Error("storage"));
    await show();
    await fireEvent.press(screen.getByTestId("jobs.signOutButton"));
    expect(mockSignOut).not.toHaveBeenCalled();
    const buttons = alert.mock.calls[0][2] as AlertButton[];
    await act(async () => {
      buttons[1].onPress?.();
    });
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});

describe("@/features/jobs/types", () => {
  test("types module has no runtime exports", () => {
    expect(Object.keys(jest.requireActual("@/features/jobs/types"))).toEqual([]);
  });

  test("types JobSearchParams allows every field to be omitted", () => {
    const params: JobSearchParams = {};
    expect(params).toEqual({});
  });

  test("types JobSearchParams rejects an unknown pay period at type level", () => {
    // @ts-expect-error only HOUR and MONTH are valid; Jest itself does not type-check.
    const params: JobSearchParams = { payPeriod: "YEAR" };
    expect(params.payPeriod).toBe("YEAR");
  });
});
