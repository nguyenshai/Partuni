import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { router, Stack } from "expo-router";
import type { ReactElement } from "react";

import { useAdminJobList } from "@/features/admin/hooks/useAdminJobList";
import { useJobModeration } from "@/features/admin/hooks/useJobModeration";
import { useUserDetails } from "@/features/admin/hooks/useUserDetails";
import { useUserList } from "@/features/admin/hooks/useUserList";
import { useVerificationDetails } from "@/features/admin/hooks/useVerificationDetails";
import { useVerificationList } from "@/features/admin/hooks/useVerificationList";
import { HIDE_CATEGORIES } from "@/features/admin/moderation";
import JobListScreen from "@/features/admin/screens/JobListScreen";
import JobModerationScreen from "@/features/admin/screens/JobModerationScreen";
import UserDetailsScreen from "@/features/admin/screens/UserDetailsScreen";
import UserListScreen from "@/features/admin/screens/UserListScreen";
import VerificationDetailsScreen from "@/features/admin/screens/VerificationDetailsScreen";
import VerificationListScreen from "@/features/admin/screens/VerificationListScreen";
import { SignOutButton } from "@/features/auth/components/SignOutButton";

jest.mock("expo-router", () => ({ router: { push: jest.fn() }, Stack: { Screen: jest.fn(() => null) } }));
jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));
jest.mock("@/features/auth/components/SignOutButton", () => ({ SignOutButton: jest.fn(() => null) }));
jest.mock("@/features/admin/hooks/useAdminJobList", () => ({ useAdminJobList: jest.fn() }));
jest.mock("@/features/admin/hooks/useJobModeration", () => ({ useJobModeration: jest.fn() }));
jest.mock("@/features/admin/hooks/useUserDetails", () => ({ useUserDetails: jest.fn() }));
jest.mock("@/features/admin/hooks/useUserList", () => ({ useUserList: jest.fn() }));
jest.mock("@/features/admin/hooks/useVerificationDetails", () => ({ useVerificationDetails: jest.fn() }));
jest.mock("@/features/admin/hooks/useVerificationList", () => ({ useVerificationList: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
});

const load = (over: object = {}) => ({ data: null as unknown, loading: false, error: null as string | null, reload: jest.fn(), ...over });

describe("JobListScreen", () => {
  const job = {
    id: "j1",
    title: "Barista",
    companyName: "Cafe Co",
    city: "Hanoi",
    state: "PUBLISHED",
    visibility: "VISIBLE",
    postedAt: "2026-03-01T17:00:00Z",
    deadline: null,
  };

  function setup(jobs: object = {}, over: object = {}) {
    const hook = { text: "", setText: jest.fn(), visibility: "ALL", jobs: load(jobs), search: jest.fn(), chooseVisibility: jest.fn(), ...over };
    jest.mocked(useAdminJobList).mockReturnValue(hook as unknown as ReturnType<typeof useAdminJobList>);
    return hook;
  }

  test("JobListScreen shows each job with badges and the Vietnam posting date", async () => {
    setup({ data: [job, { ...job, id: "j2", title: null, visibility: "HIDDEN", state: "CLOSED", postedAt: null }] });
    await render(<JobListScreen />);
    const first = within(screen.getByTestId("adminJobs.item.j1"));
    expect(first.getByText("Barista")).toBeTruthy();
    expect(first.getByText("Cafe Co")).toBeTruthy();
    expect(first.getByText("Published")).toBeTruthy();
    expect(first.getByText("Visible")).toBeTruthy();
    expect(first.getByText("Posted: 02/03/2026")).toBeTruthy();
    const second = within(screen.getByTestId("adminJobs.item.j2"));
    expect(second.getByText("Untitled job")).toBeTruthy();
    expect(second.getByText("Closed")).toBeTruthy();
    expect(second.getByText("Hidden")).toBeTruthy();
    expect(second.getByText("Posted: —")).toBeTruthy();
  });

  test("JobListScreen falls back to the raw state when it has no label", async () => {
    setup({ data: [{ ...job, state: "ARCHIVED" }] });
    await render(<JobListScreen />);
    expect(screen.getByText("ARCHIVED")).toBeTruthy();
  });

  test("JobListScreen opens the job when a row is pressed", async () => {
    setup({ data: [job] });
    await render(<JobListScreen />);
    await fireEvent.press(screen.getByTestId("adminJobs.item.j1"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/(admin)/jobs/[id]", params: { id: "j1" } });
  });

  test("JobListScreen wires the search field, button and visibility filter", async () => {
    const hook = setup({}, { text: "bar", visibility: "HIDDEN" });
    await render(<JobListScreen />);
    const input = screen.getByTestId("adminJobs.search");
    expect(input.props.value).toBe("bar");
    await fireEvent.changeText(input, "cafe");
    expect(hook.setText).toHaveBeenCalledWith("cafe");
    await fireEvent(input, "submitEditing");
    await fireEvent.press(screen.getByTestId("adminJobs.searchButton"));
    expect(hook.search).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("adminJobs.visibilityFilter.HIDDEN")).toBeSelected();
    await fireEvent.press(screen.getByTestId("adminJobs.visibilityFilter.VISIBLE"));
    expect(hook.chooseVisibility).toHaveBeenCalledWith("VISIBLE");
  });

  test("JobListScreen shows the empty message for no results", async () => {
    setup({ data: [] });
    await render(<JobListScreen />);
    expect(screen.getByTestId("adminJobs.empty")).toBeTruthy();
  });

  test("JobListScreen shows loading and hides old results", async () => {
    setup({ loading: true, data: [job] });
    await render(<JobListScreen />);
    expect(screen.getByText("Loading job postings…")).toBeTruthy();
    expect(screen.queryByTestId("adminJobs.item.j1")).toBeNull();
  });

  test("JobListScreen shows an error with retry and no list", async () => {
    const hook = setup({ error: "Server down", data: [] });
    await render(<JobListScreen />);
    expect(screen.getByText("Server down")).toBeTruthy();
    expect(screen.queryByTestId("adminJobs.empty")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminJobs.retryButton"));
    expect(hook.jobs.reload).toHaveBeenCalledTimes(1);
  });
});

describe("JobModerationScreen", () => {
  const detail = {
    id: "j1",
    title: "Barista",
    companyName: "Cafe Co",
    city: "Hanoi",
    description: "Make coffee",
    requirements: "Friendly",
    schedule: "Weekends",
    salary: "30000 VND/hour",
    state: "PUBLISHED",
    visibility: "VISIBLE",
    postedAt: "2026-03-01T00:00:00Z",
    deadline: "2026-04-01T16:59:00Z",
    version: 1,
    history: [] as object[],
  };

  function setup(over: Record<string, unknown> = {}) {
    const j = "j" in over ? over.j : detail;
    const hook = {
      job: load({ data: j }),
      j,
      busy: false,
      sheet: false,
      setSheet: jest.fn(),
      openSheet: jest.fn(),
      category: null,
      setCategory: jest.fn(),
      note: "",
      setNote: jest.fn(),
      reason: "",
      setReason: jest.fn(),
      fieldError: null,
      error: null,
      success: null,
      send: jest.fn(),
      ...over,
    };
    jest.mocked(useJobModeration).mockReturnValue(hook as unknown as ReturnType<typeof useJobModeration>);
    return hook;
  }

  test("JobModerationScreen shows only the spinner on first load", async () => {
    setup({ j: null, job: load({ loading: true }) });
    await render(<JobModerationScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(screen.queryByTestId("adminJob.history")).toBeNull();
  });

  test("JobModerationScreen keeps the job visible during a reload", async () => {
    setup({ job: load({ loading: true }) });
    await render(<JobModerationScreen />);
    expect(screen.getByText("Barista")).toBeTruthy();
  });

  test.each([
    ["Not found", "Not found"],
    [null, "The job could not be loaded."],
  ])("JobModerationScreen with no job and error %s shows a retry", async (error, message) => {
    const job = load({ error });
    setup({ j: null, job });
    await render(<JobModerationScreen />);
    expect(screen.getByText(message)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminJob.retryButton"));
    expect(job.reload).toHaveBeenCalledTimes(1);
  });

  test("JobModerationScreen shows the details and empty history", async () => {
    setup();
    await render(<JobModerationScreen />);
    for (const text of ["Barista", "Cafe Co", "Published", "Visible", "Hanoi", "30000 VND/hour", "Weekends", "01/03/2026", "01/04/2026", "Make coffee", "Friendly", "No moderation yet."]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  test("JobModerationScreen shows placeholders for missing values", async () => {
    setup({ j: { ...detail, title: "", city: null, salary: null, schedule: null, postedAt: null, deadline: null, description: "", requirements: null } });
    await render(<JobModerationScreen />);
    expect(screen.getByText("Untitled job")).toBeTruthy();
    expect(screen.getAllByText("—")).toHaveLength(7);
  });

  test("JobModerationScreen lists history entries", async () => {
    const entry = { reason: "Fraud report", adminEmail: "a@x.test", changedAt: "2026-03-01T17:00:00Z" };
    setup({ j: { ...detail, history: [{ ...entry, action: "HIDE" }, { ...entry, action: "RESTORE", reason: "Fixed" }] } });
    await render(<JobModerationScreen />);
    const history = within(screen.getByTestId("adminJob.history"));
    expect(history.getByText("Hidden")).toBeTruthy();
    expect(history.getByText("Restored")).toBeTruthy();
    expect(history.getByText("Fraud report")).toBeTruthy();
    expect(history.getByText("Fixed")).toBeTruthy();
    expect(history.getAllByText("by a@x.test")).toHaveLength(2);
    expect(history.getAllByText("02/03/2026 00:00 (UTC+7)")).toHaveLength(2);
  });

  test("JobModerationScreen shows success, action error and load error over the job", async () => {
    const job = load({ error: "Reload failed" });
    setup({ job, success: "Job restored.", error: "Action failed" });
    await render(<JobModerationScreen />);
    expect(screen.getByText("Job restored.")).toBeTruthy();
    expect(screen.getByText("Action failed")).toBeTruthy();
    expect(screen.getByText("Reload failed")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminJob.retryButton"));
    expect(job.reload).toHaveBeenCalledTimes(1);
  });

  test("JobModerationScreen opens the sheet from the hide button", async () => {
    const hook = setup();
    await render(<JobModerationScreen />);
    expect(screen.queryByTestId("adminJob.confirmButton")).toBeNull();
    expect(screen.queryByTestId("adminJob.restoreButton")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminJob.hideButton"));
    expect(hook.openSheet).toHaveBeenCalledTimes(1);
  });

  test("JobModerationScreen hide sheet takes a category and note, sends and closes", async () => {
    const hook = setup({ sheet: true, fieldError: "Choose a reason category" });
    await render(<JobModerationScreen />);
    expect(screen.getByText("Students will no longer see this job. The recruiter sees the reason.")).toBeTruthy();
    expect(screen.getByText("Choose a reason category")).toBeTruthy();
    for (const c of HIDE_CATEGORIES) expect(screen.getByText(c.label)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminJob.category.FRAUD"));
    expect(hook.setCategory).toHaveBeenCalledWith("FRAUD");
    expect(screen.getByTestId("adminJob.note").props.maxLength).toBe(500);
    await fireEvent.changeText(screen.getByTestId("adminJob.note"), "spam");
    expect(hook.setNote).toHaveBeenCalledWith("spam");
    await fireEvent.press(screen.getByTestId("adminJob.confirmButton"));
    expect(hook.send).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId("adminJob.cancelButton"));
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(hook.setSheet.mock.calls).toEqual([[false], [false]]);
  });

  test("JobModerationScreen restore sheet takes a reason", async () => {
    const hook = setup({ j: { ...detail, visibility: "HIDDEN" }, sheet: true, fieldError: "Give a reason for restoring this job" });
    await render(<JobModerationScreen />);
    expect(screen.getByText("Students can see this job again.")).toBeTruthy();
    expect(screen.getByText("Give a reason for restoring this job")).toBeTruthy();
    expect(screen.queryByTestId("adminJob.note")).toBeNull();
    expect(screen.queryByTestId("adminJob.hideButton")).toBeNull();
    await fireEvent.changeText(screen.getByTestId("adminJob.reason"), "Fixed");
    expect(hook.setReason).toHaveBeenCalledWith("Fixed");
    await fireEvent.press(screen.getByTestId("adminJob.restoreButton"));
    expect(hook.openSheet).toHaveBeenCalledTimes(1);
  });

  test("JobModerationScreen locks the sheet while busy", async () => {
    const hook = setup({ sheet: true, busy: true });
    await render(<JobModerationScreen />);
    for (const id of ["hideButton", "confirmButton", "cancelButton", "note", "category.FRAUD"]) {
      expect(screen.getByTestId(`adminJob.${id}`)).toBeDisabled();
    }
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(hook.setSheet).not.toHaveBeenCalled();
  });
});

describe("UserDetailsScreen", () => {
  const account = {
    accountId: "u1",
    email: "stu@x.test",
    role: "STUDENT",
    state: "ACTIVE",
    displayName: "Sam",
    createdAt: "2026-03-01T17:00:00Z",
    stateHistory: [] as object[],
  };

  function setup(over: Record<string, unknown> = {}) {
    const u = "u" in over ? over.u : account;
    const hook = {
      session: { userId: "admin" },
      user: load({ data: u }),
      u,
      busy: false,
      reason: "",
      setReason: jest.fn(),
      reasonError: null,
      error: null,
      success: null,
      sheet: false,
      setSheet: jest.fn(),
      send: jest.fn(),
      ...over,
    };
    jest.mocked(useUserDetails).mockReturnValue(hook as unknown as ReturnType<typeof useUserDetails>);
    return hook;
  }

  test("UserDetailsScreen shows the spinner on first load", async () => {
    setup({ u: null, user: load({ loading: true }) });
    await render(<UserDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
  });

  test.each([
    ["Forbidden", "Forbidden"],
    [null, "The account could not be loaded."],
  ])("UserDetailsScreen with no user and error %s shows a retry", async (error, message) => {
    const user = load({ error });
    setup({ u: null, user });
    await render(<UserDetailsScreen />);
    expect(screen.getByText(message)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminUser.retryButton"));
    expect(user.reload).toHaveBeenCalledTimes(1);
  });

  test("UserDetailsScreen shows an active account and can open the suspend sheet", async () => {
    const hook = setup();
    await render(<UserDetailsScreen />);
    for (const text of ["stu@x.test", "Sam", "Student", "Active", "02/03/2026", "No state changes yet."]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.queryByTestId("adminUser.ownAccount")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminUser.suspendButton"));
    expect(hook.setSheet).toHaveBeenCalledWith(true);
  });

  test("UserDetailsScreen does not let an admin suspend their own account", async () => {
    setup({ session: { userId: "u1" } });
    await render(<UserDetailsScreen />);
    expect(screen.getByTestId("adminUser.ownAccount")).toBeTruthy();
    expect(screen.queryByTestId("adminUser.suspendButton")).toBeNull();
  });

  test("UserDetailsScreen shows history, role fallback and missing name", async () => {
    setup({
      u: {
        ...account,
        role: "GUEST",
        displayName: null,
        stateHistory: [{ fromState: "ACTIVE", toState: "SUSPENDED", reason: "Abuse", adminEmail: "a@x.test", changedAt: "2026-03-01T17:00:00Z" }],
      },
    });
    await render(<UserDetailsScreen />);
    expect(screen.getByText("GUEST")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
    expect(screen.getByText("ACTIVE → SUSPENDED")).toBeTruthy();
    expect(screen.getByText("Abuse")).toBeTruthy();
    expect(screen.getByText("by a@x.test")).toBeTruthy();
    expect(screen.getByText("02/03/2026 00:00 (UTC+7)")).toBeTruthy();
  });

  test("UserDetailsScreen suspend sheet edits the reason, sends true and closes", async () => {
    const hook = setup({ sheet: true });
    await render(<UserDetailsScreen />);
    expect(screen.getByText("stu@x.test is signed out and cannot sign in.")).toBeTruthy();
    expect(screen.getByText('Leave empty to use "Violated app policy"')).toBeTruthy();
    expect(screen.getByTestId("adminUser.reason").props.maxLength).toBe(500);
    await fireEvent.changeText(screen.getByTestId("adminUser.reason"), "Spam");
    expect(hook.setReason).toHaveBeenCalledWith("Spam");
    await fireEvent.press(screen.getByTestId("adminUser.confirmButton"));
    expect(hook.send).toHaveBeenCalledWith(true);
    await fireEvent.press(screen.getByTestId("adminUser.cancelButton"));
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(hook.setSheet.mock.calls).toEqual([[false], [false]]);
  });

  test("UserDetailsScreen shows the reason error in place of the hint", async () => {
    setup({ sheet: true, reasonError: "Too long" });
    await render(<UserDetailsScreen />);
    expect(screen.getByText("Too long")).toBeTruthy();
    expect(screen.queryByText('Leave empty to use "Violated app policy"')).toBeNull();
  });

  test("UserDetailsScreen reactivates a suspended account", async () => {
    const hook = setup({ u: { ...account, state: "SUSPENDED" }, sheet: true });
    await render(<UserDetailsScreen />);
    expect(screen.getByText("Suspended")).toBeTruthy();
    expect(screen.getByText("stu@x.test can sign in again.")).toBeTruthy();
    expect(screen.queryByTestId("adminUser.reason")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminUser.reactivateButton"));
    expect(hook.setSheet).toHaveBeenCalledWith(true);
    await fireEvent.press(screen.getByTestId("adminUser.confirmButton"));
    expect(hook.send).toHaveBeenCalledWith(false);
  });

  test("UserDetailsScreen shows banners and retries a failed reload", async () => {
    const user = load({ error: "Reload failed" });
    setup({ user, success: "Account suspended.", error: "Action failed" });
    await render(<UserDetailsScreen />);
    expect(screen.getByText("Account suspended.")).toBeTruthy();
    expect(screen.getByText("Action failed")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminUser.retryButton"));
    expect(user.reload).toHaveBeenCalledTimes(1);
  });

  test("UserDetailsScreen locks the sheet while busy", async () => {
    const hook = setup({ sheet: true, busy: true });
    await render(<UserDetailsScreen />);
    for (const id of ["suspendButton", "confirmButton", "cancelButton", "reason"]) {
      expect(screen.getByTestId(`adminUser.${id}`)).toBeDisabled();
    }
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(hook.setSheet).not.toHaveBeenCalled();
  });
});

describe("UserListScreen", () => {
  const account = { accountId: "u1", email: "stu@x.test", role: "STUDENT", state: "ACTIVE", displayName: "Sam", createdAt: "2026-03-01T17:00:00Z" };

  function setup(users: object = {}, over: object = {}) {
    const hook = {
      text: "",
      setText: jest.fn(),
      role: "ALL",
      state: "ALL",
      users: load(users),
      search: jest.fn(),
      chooseRole: jest.fn(),
      chooseState: jest.fn(),
      ...over,
    };
    jest.mocked(useUserList).mockReturnValue(hook as unknown as ReturnType<typeof useUserList>);
    return hook;
  }

  test("UserListScreen shows account rows and opens one", async () => {
    setup({ data: [account, { ...account, accountId: "u2", displayName: null, role: "ADMINISTRATOR", state: "SUSPENDED" }] });
    await render(<UserListScreen />);
    const first = within(screen.getByTestId("adminUsers.item.u1"));
    for (const text of ["stu@x.test", "Sam", "Student", "Active", "Created: 02/03/2026"]) {
      expect(first.getByText(text)).toBeTruthy();
    }
    const second = within(screen.getByTestId("adminUsers.item.u2"));
    expect(second.getByText("—")).toBeTruthy();
    expect(second.getByText("Admin")).toBeTruthy();
    expect(second.getByText("Suspended")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminUsers.item.u2"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/(admin)/users/[id]", params: { id: "u2" } });
  });

  test("UserListScreen falls back to raw role and state values", async () => {
    setup({ data: [{ ...account, role: "GUEST", state: "LOCKED" }] });
    await render(<UserListScreen />);
    expect(screen.getByText("GUEST")).toBeTruthy();
    expect(screen.getByText("LOCKED")).toBeTruthy();
  });

  test("UserListScreen wires search and both filters", async () => {
    const hook = setup({}, { role: "RECRUITER", state: "SUSPENDED" });
    await render(<UserListScreen />);
    await fireEvent.changeText(screen.getByTestId("adminUsers.search"), "sam");
    expect(hook.setText).toHaveBeenCalledWith("sam");
    await fireEvent(screen.getByTestId("adminUsers.search"), "submitEditing");
    await fireEvent.press(screen.getByTestId("adminUsers.searchButton"));
    expect(hook.search).toHaveBeenCalledTimes(2);
    expect(screen.getByTestId("adminUsers.roleFilter.RECRUITER")).toBeSelected();
    expect(screen.getByTestId("adminUsers.stateFilter.SUSPENDED")).toBeSelected();
    await fireEvent.press(screen.getByTestId("adminUsers.roleFilter.STUDENT"));
    expect(hook.chooseRole).toHaveBeenCalledWith("STUDENT");
    await fireEvent.press(screen.getByTestId("adminUsers.stateFilter.ACTIVE"));
    expect(hook.chooseState).toHaveBeenCalledWith("ACTIVE");
  });

  test.each([
    ["adminUsers.jobsButton", "/(admin)/jobs"],
    ["adminUsers.verificationsButton", "/(admin)/verifications"],
  ])("UserListScreen button %s navigates to %s", async (testID, path) => {
    setup();
    await render(<UserListScreen />);
    await fireEvent.press(screen.getByTestId(testID));
    expect(router.push).toHaveBeenCalledWith(path);
  });

  test("UserListScreen puts the sign out button in the header", async () => {
    setup();
    await render(<UserListScreen />);
    const props = jest.mocked(Stack.Screen).mock.calls[0][0] as unknown as { options: { headerRight: () => ReactElement<{ testID: string }> } };
    const button = props.options.headerRight();
    expect(button.type).toBe(SignOutButton);
    expect(button.props.testID).toBe("adminUsers.signOutButton");
  });

  test("UserListScreen shows the empty message", async () => {
    setup({ data: [] });
    await render(<UserListScreen />);
    expect(screen.getByTestId("adminUsers.empty")).toBeTruthy();
  });

  test("UserListScreen shows loading and hides old results", async () => {
    setup({ loading: true, data: [account] });
    await render(<UserListScreen />);
    expect(screen.getByText("Loading accounts…")).toBeTruthy();
    expect(screen.queryByTestId("adminUsers.item.u1")).toBeNull();
  });

  test("UserListScreen shows an error with retry and no list", async () => {
    const hook = setup({ error: "Server down", data: [] });
    await render(<UserListScreen />);
    expect(screen.getByText("Server down")).toBeTruthy();
    expect(screen.queryByTestId("adminUsers.empty")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminUsers.retryButton"));
    expect(hook.users.reload).toHaveBeenCalledTimes(1);
  });
});

describe("VerificationDetailsScreen", () => {
  const detail = {
    id: "v1",
    companyName: "Cafe Co",
    businessName: "Cafe Company Ltd",
    businessReference: "0101",
    status: "PENDING",
    reviewNote: null,
    reviewerEmail: null,
    submittedAt: "2026-03-01T17:00:00Z",
    reviewedAt: null,
    version: 1,
    company: {
      name: "Cafe",
      description: "Coffee shop",
      city: "Hanoi",
      contactEmail: "hi@cafe.test",
      website: "cafe.test",
      phone: "0901234567",
      industry: "Food",
    },
    history: [] as object[],
  };

  function setup(over: Record<string, unknown> = {}) {
    const r = "r" in over ? over.r : detail;
    const hook = {
      request: load({ data: r }),
      r,
      busy: false,
      sheet: null,
      setSheet: jest.fn(),
      open: jest.fn(),
      note: "",
      setNote: jest.fn(),
      noteMessage: null,
      error: null,
      success: null,
      send: jest.fn(),
      ...over,
    };
    jest.mocked(useVerificationDetails).mockReturnValue(hook as unknown as ReturnType<typeof useVerificationDetails>);
    return hook;
  }

  test("VerificationDetailsScreen shows the spinner on first load", async () => {
    setup({ r: null, request: load({ loading: true }) });
    await render(<VerificationDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
  });

  test.each([
    ["Not found", "Not found"],
    [null, "The request could not be loaded."],
  ])("VerificationDetailsScreen with no request and error %s shows a retry", async (error, message) => {
    const request = load({ error });
    setup({ r: null, request });
    await render(<VerificationDetailsScreen />);
    expect(screen.getByText(message)).toBeTruthy();
    await fireEvent.press(screen.getByTestId("adminVerification.retryButton"));
    expect(request.reload).toHaveBeenCalledTimes(1);
  });

  test("VerificationDetailsScreen shows a pending request with its profile and actions", async () => {
    const hook = setup();
    await render(<VerificationDetailsScreen />);
    for (const text of ["Cafe Co", "Verification pending", "Cafe Company Ltd", "0101", "02/03/2026", "Cafe", "Hanoi", "hi@cafe.test", "cafe.test", "0901234567", "Food", "Coffee shop"]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(screen.queryByText("Review note")).toBeNull();
    expect(screen.queryByText("Reviewed by")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminVerification.verifyButton"));
    await fireEvent.press(screen.getByTestId("adminVerification.rejectButton"));
    expect(hook.open.mock.calls).toEqual([["VERIFIED"], ["REJECTED"]]);
  });

  test("VerificationDetailsScreen shows placeholders for an empty profile", async () => {
    const company = { name: null, description: null, city: null, contactEmail: null, website: null, phone: null, industry: null };
    setup({ r: { ...detail, company } });
    await render(<VerificationDetailsScreen />);
    expect(screen.getAllByText("—")).toHaveLength(7);
  });

  test.each([
    ["VERIFIED", "Verified"],
    ["REJECTED", "Verification rejected"],
    ["UNKNOWN", "UNKNOWN"],
  ])("VerificationDetailsScreen has no decision buttons for status %s", async (status, label) => {
    setup({ r: { ...detail, status, reviewNote: "Checked", reviewerEmail: "a@x.test" } });
    await render(<VerificationDetailsScreen />);
    expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getByText("Checked")).toBeTruthy();
    expect(screen.getByText("a@x.test")).toBeTruthy();
    expect(screen.queryByTestId("adminVerification.verifyButton")).toBeNull();
    expect(screen.queryByTestId("adminVerification.rejectButton")).toBeNull();
  });

  test("VerificationDetailsScreen dates history by review time, else submission time", async () => {
    const base = { businessName: "Old Name", submittedAt: "2026-01-01T00:00:00Z" };
    setup({
      r: {
        ...detail,
        history: [
          { ...base, id: "h1", status: "REJECTED", reviewNote: "Wrong number", reviewedAt: "2026-01-02T00:00:00Z" },
          { ...base, id: "h2", status: "PENDING", reviewNote: null, reviewedAt: null },
        ],
      },
    });
    await render(<VerificationDetailsScreen />);
    const history = within(screen.getByTestId("adminVerification.history"));
    expect(history.getByText("Verification rejected")).toBeTruthy();
    expect(history.getByText("Verification pending")).toBeTruthy();
    expect(history.getByText("Wrong number")).toBeTruthy();
    expect(history.getAllByText("Old Name")).toHaveLength(2);
    expect(history.getByText("02/01/2026 07:00 (UTC+7)")).toBeTruthy();
    expect(history.getByText("01/01/2026 07:00 (UTC+7)")).toBeTruthy();
  });

  test.each([
    ["VERIFIED", "Verify", "A Verified badge shows on the company and its jobs."],
    ["REJECTED", "Reject", "No badge is shown. The recruiter sees your note and can request again."],
  ])("VerificationDetailsScreen sheet for %s edits, sends and closes", async (sheet, title, text) => {
    const hook = setup({ sheet });
    await render(<VerificationDetailsScreen />);
    expect(screen.getByText(text)).toBeTruthy();
    expect(within(screen.getByTestId("adminVerification.confirmButton")).getByText(title)).toBeTruthy();
    expect(screen.getByTestId("adminVerification.note").props.maxLength).toBe(500);
    await fireEvent.changeText(screen.getByTestId("adminVerification.note"), "ok");
    expect(hook.setNote).toHaveBeenCalledWith("ok");
    await fireEvent.press(screen.getByTestId("adminVerification.confirmButton"));
    expect(hook.send).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByTestId("adminVerification.cancelButton"));
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(hook.setSheet.mock.calls).toEqual([[null], [null]]);
  });

  test("VerificationDetailsScreen shows the note error and banners", async () => {
    const request = load({ error: "Reload failed" });
    setup({ request, sheet: "REJECTED", noteMessage: "Write a short review note", success: "Saved", error: "Action failed" });
    await render(<VerificationDetailsScreen />);
    for (const text of ["Write a short review note", "Saved", "Action failed", "Reload failed"]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    await fireEvent.press(screen.getByTestId("adminVerification.retryButton"));
    expect(request.reload).toHaveBeenCalledTimes(1);
  });

  test("VerificationDetailsScreen locks the sheet while busy", async () => {
    const hook = setup({ sheet: "VERIFIED", busy: true });
    await render(<VerificationDetailsScreen />);
    for (const id of ["verifyButton", "rejectButton", "confirmButton", "cancelButton", "note"]) {
      expect(screen.getByTestId(`adminVerification.${id}`)).toBeDisabled();
    }
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(hook.setSheet).not.toHaveBeenCalled();
  });
});

describe("VerificationListScreen", () => {
  const item = { id: "v1", companyName: "Cafe Co", businessName: "Cafe Ltd", status: "PENDING", submittedAt: "2026-03-01T17:00:00Z" };

  function setup(requests: object = {}, status = "PENDING") {
    const hook = { status, requests: load(requests), choose: jest.fn() };
    jest.mocked(useVerificationList).mockReturnValue(hook as unknown as ReturnType<typeof useVerificationList>);
    return hook;
  }

  test.each([
    ["PENDING", "Verification pending"],
    ["VERIFIED", "Verified"],
    ["REJECTED", "Verification rejected"],
    ["UNKNOWN", "UNKNOWN"],
  ])("VerificationListScreen shows a %s row", async (status, label) => {
    setup({ data: [{ ...item, status }] });
    await render(<VerificationListScreen />);
    const row = within(screen.getByTestId("adminVerifications.item.v1"));
    expect(row.getByText(label)).toBeTruthy();
    expect(row.getByText("Cafe Co")).toBeTruthy();
    expect(row.getByText("Registered as: Cafe Ltd")).toBeTruthy();
    expect(row.getByText("Requested: 02/03/2026")).toBeTruthy();
  });

  test("VerificationListScreen opens a request", async () => {
    setup({ data: [item] });
    await render(<VerificationListScreen />);
    await fireEvent.press(screen.getByTestId("adminVerifications.item.v1"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/(admin)/verifications/[id]", params: { id: "v1" } });
  });

  test("VerificationListScreen selects and changes the status filter", async () => {
    const hook = setup();
    await render(<VerificationListScreen />);
    expect(screen.getByTestId("adminVerifications.statusFilter.PENDING")).toBeSelected();
    await fireEvent.press(screen.getByTestId("adminVerifications.statusFilter.ALL"));
    expect(hook.choose).toHaveBeenCalledWith("ALL");
  });

  test("VerificationListScreen shows the empty message", async () => {
    setup({ data: [] });
    await render(<VerificationListScreen />);
    expect(screen.getByTestId("adminVerifications.empty")).toBeTruthy();
  });

  test("VerificationListScreen shows loading and hides old results", async () => {
    setup({ loading: true, data: [item] });
    await render(<VerificationListScreen />);
    expect(screen.getByText("Loading requests…")).toBeTruthy();
    expect(screen.queryByTestId("adminVerifications.item.v1")).toBeNull();
  });

  test("VerificationListScreen shows an error with retry and no list", async () => {
    const hook = setup({ error: "Server down", data: [] });
    await render(<VerificationListScreen />);
    expect(screen.getByText("Server down")).toBeTruthy();
    expect(screen.queryByTestId("adminVerifications.empty")).toBeNull();
    await fireEvent.press(screen.getByTestId("adminVerifications.retryButton"));
    expect(hook.requests.reload).toHaveBeenCalledTimes(1);
  });
});
