import { act, fireEvent, render, renderHook, screen, userEvent, waitFor } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import { apply, getApplication, listApplications, submittedCvPath } from "@/features/applications/api";
import { useApplicationDetails } from "@/features/applications/hooks/useApplicationDetails";
import { useApplicationsList } from "@/features/applications/hooks/useApplicationsList";
import { useApply } from "@/features/applications/hooks/useApply";
import ApplicationDetailsScreen from "@/features/applications/screens/ApplicationDetailsScreen";
import ApplicationsListScreen from "@/features/applications/screens/ApplicationsListScreen";
import ApplyScreen from "@/features/applications/screens/ApplyScreen";
import type { ApplicationListItem, ApplyRequest, StudentApplicationDetail } from "@/features/applications/types";
import { listCvs } from "@/features/cvs/api";
import { getJob } from "@/features/jobs/api";
import { getProfile } from "@/features/profile/api";
import { ApiError, request, requestWithStatus } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: {
      replace: jest.fn(),
      push: jest.fn(),
      navigate: jest.fn(),
      back: jest.fn(),
      dismissAll: jest.fn(),
      dismissTo: jest.fn(),
    },
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
    Stack: { Screen: () => null },
  };
});
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: jest.fn(),
  requestWithStatus: jest.fn(),
}));
jest.mock("@/shared/lib/pdf", () => ({ openPdf: jest.fn() }));
jest.mock("@/features/cvs/api", () => ({ listCvs: jest.fn() }));
jest.mock("@/features/jobs/api", () => ({ getJob: jest.fn() }));
jest.mock("@/features/profile/api", () => ({ getProfile: jest.fn() }));

const requestMock = request as jest.Mock;
const statusMock = requestWithStatus as jest.Mock;
const paramsMock = useLocalSearchParams as jest.Mock;
const openPdfMock = openPdf as jest.Mock;
const getJobMock = getJob as jest.Mock;
const listCvsMock = listCvs as jest.Mock;
const getProfileMock = getProfile as jest.Mock;

const never = () => new Promise<never>(() => {});

const item: ApplicationListItem = {
  applicationId: "a1",
  jobId: "j1",
  jobTitle: "Barista",
  companyName: "Cafe Co",
  status: "PENDING",
  submittedAt: "2026-03-01T03:00:00Z",
  jobAvailability: "OPEN",
};

const detail: StudentApplicationDetail = {
  ...item,
  cvVersionId: "c1",
  coverNote: "Hello",
  cvDisplayName: "My CV",
  submittedProfile: {
    fullName: "An Nguyen",
    contactEmail: "an@example.com",
    phone: "0901234567",
    education: "University",
    skills: "Coffee",
    experience: "One year",
    availability: "Weekends",
  },
  portfolioLinks: [{ label: "GitHub", url: "https://example.com/an" }],
  history: [{ status: "PENDING", changedAt: "2026-03-02T03:00:00Z", message: null }],
};

const job = {
  id: "j1",
  title: "Barista",
  companyName: "Cafe Co",
  deadline: "2026-11-30T16:59:00Z",
  acceptingApplications: true,
  myApplicationId: null,
};
const cv = { id: "c1", displayName: "My CV", originalFilename: "cv.pdf", sizeBytes: 2048, uploadedAt: "2026-01-01T00:00:00Z" };
const profile = {
  fullName: "An Nguyen",
  contactEmail: "an@example.com",
  phone: null,
  portfolioLinks: [],
  complete: true,
};
const created = { status: 201, data: { applicationId: "a9", jobId: "j1", status: "PENDING", submittedAt: "2026-03-01T03:00:00Z" } };

beforeEach(() => {
  jest.clearAllMocks();
  for (const mock of [requestMock, statusMock, paramsMock, openPdfMock, getJobMock, listCvsMock, getProfileMock]) {
    mock.mockReset();
  }
  paramsMock.mockReturnValue({ id: "j1" });
  getJobMock.mockResolvedValue(job);
  listCvsMock.mockResolvedValue([cv]);
  getProfileMock.mockResolvedValue(profile);
});

describe("@/features/applications/api", () => {
  test("api apply reports a 201 as a new application and encodes the job id", async () => {
    statusMock.mockResolvedValue(created);
    const body: ApplyRequest = { cvVersionId: "c1" };
    await expect(apply("a/b c", body)).resolves.toEqual({ application: created.data, created: true });
    expect(statusMock).toHaveBeenCalledWith("/jobs/a%2Fb%20c/applications", { method: "POST", body });
  });

  test("api apply reports a 200 as an existing application", async () => {
    statusMock.mockResolvedValue({ status: 200, data: created.data });
    await expect(apply("j1", { cvVersionId: "c1" })).resolves.toEqual({ application: created.data, created: false });
  });

  test("api apply passes a 409 through", async () => {
    statusMock.mockRejectedValue(new ApiError(409, "Job not open"));
    await expect(apply("j1", { cvVersionId: "c1" })).rejects.toMatchObject({ status: 409, message: "Job not open" });
  });

  test("api listApplications sends the optional status and accepts an empty list", async () => {
    requestMock.mockResolvedValue([]);
    await expect(listApplications()).resolves.toEqual([]);
    expect(requestMock).toHaveBeenLastCalledWith("/applications", { query: { status: undefined } });
    await listApplications("REJECTED");
    expect(requestMock).toHaveBeenLastCalledWith("/applications", { query: { status: "REJECTED" } });
  });

  test("api listApplications passes a 400 through", async () => {
    requestMock.mockRejectedValue(new ApiError(400, "Unknown status"));
    await expect(listApplications("PENDING")).rejects.toMatchObject({ status: 400 });
  });

  test("api getApplication encodes the id and returns the detail", async () => {
    requestMock.mockResolvedValue(detail);
    await expect(getApplication("a?1")).resolves.toEqual(detail);
    expect(requestMock).toHaveBeenCalledWith("/applications/a%3F1");
  });

  test("api getApplication passes a 404 through", async () => {
    requestMock.mockRejectedValue(new ApiError(404, "Not found."));
    await expect(getApplication("x")).rejects.toMatchObject({ status: 404 });
  });

  test("api submittedCvPath encodes the id, including an empty one", () => {
    expect(submittedCvPath("a/1")).toBe("/applications/a%2F1/cv");
    expect(submittedCvPath("")).toBe("/applications//cv");
  });
});

describe("@/features/applications/hooks/useApplicationDetails", () => {
  async function ready() {
    const hook = await renderHook(() => useApplicationDetails());
    await waitFor(() => expect(hook.result.current.app.loading).toBe(false));
    return hook;
  }

  beforeEach(() => {
    paramsMock.mockReturnValue({ id: "a1", justSubmitted: "existing" });
    requestMock.mockResolvedValue(detail);
  });

  test("useApplicationDetails loads the application named in the route", async () => {
    const { result } = await ready();
    expect(requestMock).toHaveBeenCalledWith("/applications/a1");
    expect(result.current.app.data).toEqual(detail);
    expect(result.current.justSubmitted).toBe("existing");
    expect(result.current.opening).toBe(false);
    expect(result.current.cvError).toBeNull();
  });

  test("useApplicationDetails requests the text 'undefined' when the route has no id", async () => {
    // Likely defect: String(undefined) is sent to the server as an id.
    paramsMock.mockReturnValue({});
    await ready();
    expect(requestMock).toHaveBeenCalledWith("/applications/undefined");
  });

  test("useApplicationDetails exposes a load error", async () => {
    requestMock.mockRejectedValue(new ApiError(404, "Not found."));
    const { result } = await ready();
    expect(result.current.app.error).toBe("Not found.");
    expect(result.current.app.data).toBeNull();
  });

  test("useApplicationDetails opens the CV only once on a double tap", async () => {
    let finish: () => void = () => {};
    openPdfMock.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = await ready();
    await act(async () => {
      void result.current.openCv("a1", "My CV");
      void result.current.openCv("a1", "My CV");
    });
    expect(openPdfMock).toHaveBeenCalledTimes(1);
    expect(openPdfMock).toHaveBeenCalledWith("/applications/a1/cv", "My CV");
    expect(result.current.opening).toBe(true);
    await act(async () => finish());
    expect(result.current.opening).toBe(false);
  });

  test("useApplicationDetails shows a CV error and clears it on the next successful try", async () => {
    openPdfMock.mockRejectedValueOnce(new ApiError(404, "The CV could not be found.")).mockResolvedValueOnce(undefined);
    const { result } = await ready();
    await act(async () => {
      await result.current.openCv("a1", "My CV");
    });
    expect(result.current.cvError).toBe("The CV could not be found.");
    expect(result.current.opening).toBe(false);
    await act(async () => {
      await result.current.openCv("a1", "My CV");
    });
    expect(result.current.cvError).toBeNull();
    expect(openPdfMock).toHaveBeenCalledTimes(2);
  });
});

describe("@/features/applications/hooks/useApplicationsList", () => {
  async function ready() {
    const hook = await renderHook(() => useApplicationsList());
    await waitFor(() => expect(hook.result.current.apps.loading).toBe(false));
    return hook;
  }

  test("useApplicationsList starts with all applications", async () => {
    requestMock.mockResolvedValue([item]);
    const { result } = await ready();
    expect(result.current.filter).toBe("ALL");
    expect(result.current.apps.data).toEqual([item]);
    expect(requestMock).toHaveBeenCalledWith("/applications", { query: { status: undefined } });
  });

  test("useApplicationsList reloads with the chosen filter and back to all", async () => {
    requestMock.mockResolvedValue([]);
    const { result } = await ready();
    await act(async () => result.current.choose("ACCEPTED"));
    expect(result.current.filter).toBe("ACCEPTED");
    expect(requestMock).toHaveBeenLastCalledWith("/applications", { query: { status: "ACCEPTED" } });
    await act(async () => result.current.apps.reload());
    expect(requestMock).toHaveBeenLastCalledWith("/applications", { query: { status: "ACCEPTED" } });
    await act(async () => result.current.choose("ALL"));
    expect(requestMock).toHaveBeenLastCalledWith("/applications", { query: { status: undefined } });
  });

  test("useApplicationsList exposes a load error", async () => {
    requestMock.mockRejectedValue(new ApiError(0, "Offline"));
    const { result } = await ready();
    expect(result.current.apps.error).toBe("Offline");
    expect(result.current.apps.data).toBeNull();
  });
});

describe("@/features/applications/hooks/useApply", () => {
  async function ready() {
    const hook = await renderHook(() => useApply());
    await waitFor(() => expect(hook.result.current.loaded.loading).toBe(false));
    return hook;
  }

  async function atReview(note = "") {
    const hook = await ready();
    await act(async () => {
      hook.result.current.setCvId("c1");
      hook.result.current.setCoverNote(note);
    });
    await act(async () => hook.result.current.review());
    return hook;
  }

  async function confirm(hook: Awaited<ReturnType<typeof ready>>) {
    await act(async () => {
      await hook.result.current.confirm();
    });
  }

  test("useApply loads the job, CVs and profile", async () => {
    const { result } = await ready();
    expect(getJobMock).toHaveBeenCalledWith("j1");
    expect(result.current.loaded.data).toEqual({ job, cvs: [cv], profile });
    expect(result.current.step).toBe("prepare");
    expect(result.current.selectedCv).toBeNull();
  });

  test("useApply exposes a failure of any of the three loads", async () => {
    getProfileMock.mockRejectedValue(new ApiError(500, "Server error."));
    const { result } = await ready();
    expect(result.current.loaded.error).toBe("Server error.");
    expect(result.current.loaded.data).toBeNull();
  });

  test("useApply requires a CV before review", async () => {
    const { result } = await ready();
    await act(async () => result.current.review());
    expect(result.current.errors).toEqual({ cvVersionId: "Choose one PDF CV" });
    expect(result.current.step).toBe("prepare");
  });

  test("useApply accepts a cover note of exactly 1000 characters", async () => {
    const { result } = await atReview("x".repeat(1000));
    expect(result.current.errors).toEqual({});
    expect(result.current.step).toBe("review");
    expect(result.current.selectedCv).toEqual(cv);
  });

  test("useApply rejects a cover note of 1001 characters", async () => {
    const { result } = await atReview("x".repeat(1001));
    expect(result.current.errors).toEqual({ coverNote: "At most 1000 characters" });
    expect(result.current.step).toBe("prepare");
  });

  test("useApply does not submit without a selected CV", async () => {
    const hook = await ready();
    await confirm(hook);
    expect(statusMock).not.toHaveBeenCalled();
    expect(hook.result.current.submitting).toBe(false);
  });

  test("useApply sends a trimmed note and records a new application", async () => {
    statusMock.mockResolvedValue(created);
    const hook = await atReview("  Hi  ");
    await confirm(hook);
    expect(statusMock).toHaveBeenCalledWith("/jobs/j1/applications", { method: "POST", body: { cvVersionId: "c1", coverNote: "Hi" } });
    expect(hook.result.current.receivedId).toBe("a9");
    // submitting is never reset after a new application; the screen switches to the success view.
    expect(hook.result.current.submitting).toBe(true);
    expect(router.replace).not.toHaveBeenCalled();
  });

  test("useApply omits a blank note and opens an existing application", async () => {
    statusMock.mockResolvedValue({ ...created, status: 200 });
    const hook = await atReview("   ");
    await confirm(hook);
    expect(statusMock).toHaveBeenCalledWith("/jobs/j1/applications", { method: "POST", body: { cvVersionId: "c1" } });
    expect(router.replace).toHaveBeenCalledWith({
      pathname: "/(student)/applications/[id]",
      params: { id: "a9", justSubmitted: "existing" },
    });
    expect(hook.result.current.receivedId).toBeNull();
  });

  test("useApply submits twice when confirm is called twice before a re-render", async () => {
    // Likely defect: there is no synchronous double-tap guard (useApplicationDetails has one).
    statusMock.mockReturnValue(never());
    const { result } = await atReview();
    await act(async () => {
      void result.current.confirm();
      void result.current.confirm();
    });
    expect(statusMock).toHaveBeenCalledTimes(2);
  });

  test("useApply marks a job as not open on 409", async () => {
    statusMock.mockRejectedValue(new ApiError(409, "Job not open"));
    const hook = await atReview();
    await confirm(hook);
    expect(hook.result.current.notOpen).toBe(true);
    expect(hook.result.current.message).toBe("Job not open");
    expect(hook.result.current.step).toBe("review");
    expect(hook.result.current.submitting).toBe(false);
  });

  test("useApply returns to the first step for a cover note field error", async () => {
    statusMock.mockRejectedValue(new ApiError(400, "Invalid data.", { coverNote: "Too long" }));
    const hook = await atReview();
    await confirm(hook);
    expect(hook.result.current.errors).toEqual({ coverNote: "Too long" });
    expect(hook.result.current.step).toBe("prepare");
    expect(hook.result.current.cvId).toBe("c1");
    expect(listCvsMock).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["a CV field error", new ApiError(400, "Invalid data.", { cvVersionId: "Invalid CV" })],
    ["a 404", new ApiError(404, "CV not found")],
  ])("useApply drops the CV and reloads after %s", async (_name, error) => {
    statusMock.mockRejectedValue(error);
    const hook = await atReview();
    await confirm(hook);
    await waitFor(() => expect(listCvsMock).toHaveBeenCalledTimes(2));
    expect(hook.result.current.cvId).toBeNull();
    expect(hook.result.current.step).toBe("prepare");
    expect(hook.result.current.message).toBe(error.message);
    expect(hook.result.current.submitting).toBe(false);
  });

  test("useApply stays on review after a non-API error", async () => {
    statusMock.mockRejectedValue(new Error("Boom"));
    const hook = await atReview();
    await confirm(hook);
    expect(hook.result.current.message).toBe("Boom");
    expect(hook.result.current.errors).toEqual({});
    expect(hook.result.current.notOpen).toBe(false);
    expect(hook.result.current.step).toBe("review");
  });
});

describe("@/features/applications/screens/ApplicationDetailsScreen", () => {
  beforeEach(() => paramsMock.mockReturnValue({ id: "a1" }));

  async function show(data: unknown = detail) {
    requestMock.mockResolvedValue(data);
    await render(<ApplicationDetailsScreen />);
  }

  test("ApplicationDetailsScreen shows a spinner during the first load", async () => {
    requestMock.mockReturnValue(never());
    await render(<ApplicationDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeOnTheScreen();
  });

  test("ApplicationDetailsScreen shows the error and retries", async () => {
    requestMock.mockRejectedValueOnce(new ApiError(404, "Not found.")).mockResolvedValue(detail);
    await render(<ApplicationDetailsScreen />);
    expect(await screen.findByText("Not found.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("application.retryButton"));
    expect(await screen.findByText("Barista")).toBeOnTheScreen();
  });

  test("ApplicationDetailsScreen shows a fallback message for an empty response", async () => {
    await show(null);
    expect(await screen.findByText("The application could not be loaded.")).toBeOnTheScreen();
  });

  test("ApplicationDetailsScreen shows the submitted snapshot", async () => {
    await show();
    expect(await screen.findByText("Barista")).toBeOnTheScreen();
    expect(screen.getByText("Cafe Co")).toBeOnTheScreen();
    expect(screen.getByText("01/03/2026 10:00 (UTC+7)")).toBeOnTheScreen();
    expect(screen.getByText("an@example.com")).toBeOnTheScreen();
    expect(screen.getByText("https://example.com/an")).toBeOnTheScreen();
    expect(screen.getAllByText("Pending")).toHaveLength(2);
    expect(screen.getByText(/Its status stays Pending/)).toBeOnTheScreen();
    expect(screen.queryByText(/New applications to this job are closed/)).toBeNull();
    expect(screen.queryByText(/You had already applied/)).toBeNull();
  });

  test("ApplicationDetailsScreen uses fallbacks for missing values and a closed job", async () => {
    paramsMock.mockReturnValue({ id: "a1", justSubmitted: "existing" });
    await show({
      ...detail,
      jobTitle: null,
      coverNote: null,
      status: "ACCEPTED",
      jobAvailability: "EXPIRED",
      portfolioLinks: [{ label: "", url: "https://example.com/x" }],
    });
    expect(await screen.findByText("(none)")).toBeOnTheScreen();
    expect(screen.getByText("Job")).toBeOnTheScreen();
    expect(screen.getByText("Link")).toBeOnTheScreen();
    expect(screen.getByText("Expired")).toBeOnTheScreen();
    expect(screen.getByText(/You had already applied/)).toBeOnTheScreen();
    expect(screen.getByText(/New applications to this job are closed/)).toBeOnTheScreen();
    expect(screen.queryByText(/Its status stays Pending/)).toBeNull();
  });

  test("ApplicationDetailsScreen opens the CV and shows its error", async () => {
    openPdfMock.mockRejectedValue(new ApiError(404, "The CV could not be found."));
    await show();
    await fireEvent.press(await screen.findByTestId("application.openCvButton"));
    expect(openPdfMock).toHaveBeenCalledWith("/applications/a1/cv", "My CV");
    expect(await screen.findByText("The CV could not be found.")).toBeOnTheScreen();
  });

  test("ApplicationDetailsScreen navigates to the job and back to the job list", async () => {
    await show();
    await fireEvent.press(await screen.findByTestId("application.viewJobButton"));
    expect(router.navigate).toHaveBeenCalledWith({ pathname: "/(student)/jobs/[id]", params: { id: "j1" } });
    await fireEvent.press(screen.getByTestId("application.backToJobsButton"));
    expect(router.dismissTo).toHaveBeenCalledWith("/(student)/jobs");
  });
});

describe("@/features/applications/screens/ApplicationsListScreen", () => {
  test("ApplicationsListScreen shows the loading text", async () => {
    requestMock.mockReturnValue(never());
    await render(<ApplicationsListScreen />);
    expect(screen.getByText("Loading applications…")).toBeOnTheScreen();
    expect(screen.queryByTestId("applications.empty")).toBeNull();
  });

  test("ApplicationsListScreen lists applications and opens one", async () => {
    requestMock.mockResolvedValue([item, { ...item, applicationId: "a2", jobTitle: null }]);
    await render(<ApplicationsListScreen />);
    expect(await screen.findByText("Barista")).toBeOnTheScreen();
    expect(screen.getByText("Untitled job")).toBeOnTheScreen();
    expect(screen.getAllByText("Submitted: 01/03/2026 10:00 (UTC+7)")).toHaveLength(2);
    await fireEvent.press(screen.getByTestId("applications.item.a2"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/(student)/applications/[id]", params: { id: "a2" } });
  });

  test("ApplicationsListScreen offers browsing when there are no applications", async () => {
    requestMock.mockResolvedValue([]);
    await render(<ApplicationsListScreen />);
    expect(await screen.findByText("You have not applied to any jobs yet.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("applications.browseJobsButton"));
    expect(router.navigate).toHaveBeenCalledWith("/(student)/jobs");
  });

  test.each([
    ["PENDING", "No pending applications."],
    ["ACCEPTED", "No accepted applications."],
    ["REJECTED", "No rejected applications."],
  ])("ApplicationsListScreen filters by %s", async (status, text) => {
    requestMock.mockResolvedValue([]);
    await render(<ApplicationsListScreen />);
    await fireEvent.press(screen.getByTestId(`applications.statusFilter.${status}`));
    expect(await screen.findByText(text)).toBeOnTheScreen();
    expect(requestMock).toHaveBeenLastCalledWith("/applications", { query: { status } });
  });

  test("ApplicationsListScreen shows an error instead of the empty state and retries", async () => {
    requestMock.mockRejectedValueOnce(new ApiError(0, "Offline")).mockResolvedValue([item]);
    await render(<ApplicationsListScreen />);
    expect(await screen.findByText("Offline")).toBeOnTheScreen();
    expect(screen.queryByTestId("applications.empty")).toBeNull();
    await fireEvent.press(screen.getByTestId("applications.retryButton"));
    expect(await screen.findByText("Barista")).toBeOnTheScreen();
  });
});

describe("@/features/applications/screens/ApplyScreen", () => {
  async function show() {
    await render(<ApplyScreen />);
    await waitFor(() => expect(screen.queryByText("Loading…")).toBeNull());
  }

  async function toReview() {
    await show();
    await fireEvent.press(screen.getByTestId("apply.cv.c1"));
    await fireEvent.press(screen.getByTestId("apply.reviewButton"));
  }

  test("ApplyScreen shows a spinner during the first load", async () => {
    getJobMock.mockReturnValue(never());
    await render(<ApplyScreen />);
    expect(screen.getByText("Loading…")).toBeOnTheScreen();
  });

  test("ApplyScreen shows a load error and retries", async () => {
    getJobMock.mockRejectedValueOnce(new ApiError(404, "Job not found"));
    await show();
    expect(screen.getByText("Job not found")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("apply.retryButton"));
    expect(await screen.findByText("Apply for Job")).toBeOnTheScreen();
  });

  test("ApplyScreen links to an existing application", async () => {
    getJobMock.mockResolvedValue({ ...job, myApplicationId: "a7" });
    await show();
    await fireEvent.press(screen.getByTestId("apply.viewApplicationButton"));
    expect(router.replace).toHaveBeenCalledWith({ pathname: "/(student)/applications/[id]", params: { id: "a7" } });
  });

  test("ApplyScreen blocks a job that is not accepting applications", async () => {
    getJobMock.mockResolvedValue({ ...job, acceptingApplications: false });
    await show();
    expect(screen.getByText("This job is no longer accepting applications.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("apply.backButton"));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  test("ApplyScreen disables review when the CV library is empty", async () => {
    listCvsMock.mockResolvedValue([]);
    await show();
    expect(screen.getByTestId("apply.reviewButton")).toBeDisabled();
    expect(screen.queryByTestId("apply.manageCvsButton")).toBeNull();
    await fireEvent.press(screen.getByTestId("apply.goToCvsButton"));
    expect(router.push).toHaveBeenCalledWith("/(student)/cvs");
  });

  test("ApplyScreen lists CVs, validates the choice and marks the selected one", async () => {
    await show();
    expect(screen.getByText("Barista · Cafe Co")).toBeOnTheScreen();
    expect(screen.getByText("cv.pdf · 2 KB")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("apply.reviewButton"));
    expect(screen.getByText("Choose one PDF CV")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("apply.cv.c1"));
    expect(screen.getByTestId("apply.cv.c1")).toBeSelected();
    await fireEvent.press(screen.getByTestId("apply.manageCvsButton"));
    expect(router.push).toHaveBeenCalledWith("/(student)/cvs");
  });

  test("ApplyScreen counts the cover note and rejects one that is too long", async () => {
    await show();
    expect(screen.getByText("0/1000 characters")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId("apply.coverNote"), "Hello");
    expect(screen.getByText("5/1000 characters")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByTestId("apply.coverNote"), "x".repeat(1001));
    await fireEvent.press(screen.getByTestId("apply.reviewButton"));
    expect(screen.getByText("At most 1000 characters")).toBeOnTheScreen();
  });

  test("ApplyScreen reviews the application and allows editing", async () => {
    await toReview();
    expect(screen.getByText("Review before submitting")).toBeOnTheScreen();
    expect(screen.getByText("30/11/2026 23:59 (UTC+7)")).toBeOnTheScreen();
    expect(screen.getByText("My CV")).toBeOnTheScreen();
    expect(screen.getAllByText("(none)")).toHaveLength(2);
    await fireEvent.press(screen.getByTestId("apply.editButton"));
    expect(screen.getByText("Apply for Job")).toBeOnTheScreen();
  });

  test("ApplyScreen requires a complete profile before confirming", async () => {
    getProfileMock.mockResolvedValue({ ...profile, complete: false });
    await toReview();
    expect(screen.getByTestId("apply.confirmButton")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("apply.confirmButton"));
    expect(statusMock).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId("apply.editProfileButton"));
    expect(router.push).toHaveBeenCalledWith("/(student)/profile");
  });

  test("ApplyScreen disables both actions while submitting", async () => {
    statusMock.mockReturnValue(never());
    await toReview();
    // fireEvent.press waits for the promise returned by onPress, which never settles here.
    // userEvent.press triggers the handler without waiting for that promise.
    const user = userEvent.setup();
    await user.press(screen.getByTestId("apply.confirmButton"));
    expect(statusMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("apply.confirmButton")).toBeDisabled();
    expect(screen.getByTestId("apply.editButton")).toBeDisabled();
  });

  test("ApplyScreen shows the success view and its two exits", async () => {
    statusMock.mockResolvedValue(created);
    await toReview();
    await fireEvent.press(screen.getByTestId("apply.confirmButton"));
    expect(await screen.findByText("Application received")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("apply.viewApplicationsButton"));
    expect(router.navigate).toHaveBeenLastCalledWith("/(student)/applications");
    await fireEvent.press(screen.getByTestId("apply.backToExploreButton"));
    expect(router.navigate).toHaveBeenLastCalledWith("/(student)/jobs");
    expect(router.dismissAll).toHaveBeenCalledTimes(2);
  });

  test("ApplyScreen offers only going back after a 409", async () => {
    statusMock.mockRejectedValue(new ApiError(409, "Job not open"));
    await toReview();
    await fireEvent.press(screen.getByTestId("apply.confirmButton"));
    expect(await screen.findByText("Job not open")).toBeOnTheScreen();
    expect(screen.queryByTestId("apply.confirmButton")).toBeNull();
    await fireEvent.press(screen.getByTestId("apply.backButton"));
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe("@/features/applications/types", () => {
  test("types module has no runtime exports", () => {
    expect(Object.keys(jest.requireActual("@/features/applications/types"))).toEqual([]);
  });

  test("types ApplyRequest allows the cover note to be left out", () => {
    const body: ApplyRequest = { cvVersionId: "c1" };
    expect(body).toEqual({ cvVersionId: "c1" });
  });
});
