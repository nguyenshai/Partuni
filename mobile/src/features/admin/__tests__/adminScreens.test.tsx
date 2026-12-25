import { fireEvent, render, screen } from "@testing-library/react-native";

import JobListScreen from "@/features/admin/screens/JobListScreen";
import JobModerationScreen from "@/features/admin/screens/JobModerationScreen";
import UserDetailsScreen from "@/features/admin/screens/UserDetailsScreen";
import UserListScreen from "@/features/admin/screens/UserListScreen";
import VerificationDetailsScreen from "@/features/admin/screens/VerificationDetailsScreen";
import VerificationListScreen from "@/features/admin/screens/VerificationListScreen";
import { useAdminJobList } from "@/features/admin/hooks/useAdminJobList";
import { useJobModeration } from "@/features/admin/hooks/useJobModeration";
import { useUserDetails } from "@/features/admin/hooks/useUserDetails";
import { useUserList } from "@/features/admin/hooks/useUserList";
import { useVerificationDetails } from "@/features/admin/hooks/useVerificationDetails";
import { useVerificationList } from "@/features/admin/hooks/useVerificationList";
import { router } from "../../../__tests__/helpers/ui";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/auth/components/SignOutButton", () => ({ SignOutButton: () => null }));
jest.mock("@/features/admin/hooks/useAdminJobList", () => ({ useAdminJobList: jest.fn() }));
jest.mock("@/features/admin/hooks/useJobModeration", () => ({ useJobModeration: jest.fn() }));
jest.mock("@/features/admin/hooks/useUserDetails", () => ({ useUserDetails: jest.fn() }));
jest.mock("@/features/admin/hooks/useUserList", () => ({ useUserList: jest.fn() }));
jest.mock("@/features/admin/hooks/useVerificationDetails", () => ({ useVerificationDetails: jest.fn() }));
jest.mock("@/features/admin/hooks/useVerificationList", () => ({ useVerificationList: jest.fn() }));

const use = (hook: unknown, value: object) => (hook as jest.Mock).mockReturnValue(value);
const list = (data: unknown, extra = {}) => ({ data, loading: false, error: null, reload: jest.fn(), ...extra });
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const at = "2026-12-01T03:00:00Z";

describe("user list", () => {
  const user = { accountId: "u1", email: "a@b.com", displayName: null, role: "STUDENT", state: "SUSPENDED", createdAt: at };
  const state = (users: unknown) => ({ text: "", setText: jest.fn(), role: "ALL", state: "ALL", users, search: jest.fn(), chooseRole: jest.fn(), chooseState: jest.fn() });

  test("opens a user and the other admin areas", async () => {
    const s = state(list([user]));
    use(useUserList, s);
    await render(<UserListScreen />);
    await press("adminUsers.item.u1");
    await press("adminUsers.jobsButton");
    await press("adminUsers.verificationsButton");
    await press("adminUsers.searchButton");
    await press("adminUsers.roleFilter.STUDENT");
    expect(router.push).toHaveBeenCalledTimes(3);
    expect(s.search).toHaveBeenCalled();
    expect(s.chooseRole).toHaveBeenCalledWith("STUDENT");
  });

  test.each([[list([]), "adminUsers.empty"], [list(null, { error: "Down" }), "adminUsers.retryButton"]])("shows empty and error states", async (users, id) => {
    use(useUserList, state(users));
    await render(<UserListScreen />);
    expect(screen.getByTestId(id)).toBeTruthy();
  });
});

describe("user details", () => {
  const u = { accountId: "u1", email: "a@b.com", displayName: "An", role: "STUDENT", state: "ACTIVE", createdAt: at, stateHistory: [] as object[] };
  const state = (over: object) => ({ session: { userId: "admin" }, user: list(u), u, busy: false, reason: "", setReason: jest.fn(), reasonError: undefined, error: null, success: null, sheet: false, setSheet: jest.fn(), send: jest.fn(), ...over });

  test("suspends an active account from the sheet", async () => {
    const s = state({ sheet: true });
    use(useUserDetails, s);
    await render(<UserDetailsScreen />);
    await press("adminUser.suspendButton");
    await press("adminUser.confirmButton");
    await press("adminUser.cancelButton");
    expect(s.send).toHaveBeenCalledWith(true);
    expect(s.setSheet).toHaveBeenCalledWith(false);
  });

  test("hides Suspend on the administrator's own account", async () => {
    use(useUserDetails, state({ session: { userId: "u1" } }));
    await render(<UserDetailsScreen />);
    expect(screen.getByTestId("adminUser.ownAccount")).toBeTruthy();
    expect(screen.queryByTestId("adminUser.suspendButton")).toBeNull();
  });

  test("offers reactivation with the state history", async () => {
    const suspended = { ...u, state: "SUSPENDED", stateHistory: [{ fromState: "ACTIVE", toState: "SUSPENDED", reason: "Spam", adminEmail: "x@y.com", changedAt: at }] };
    use(useUserDetails, state({ u: suspended, user: list(suspended, { error: "stale" }), sheet: true }));
    await render(<UserDetailsScreen />);
    expect(screen.getByTestId("adminUser.reactivateButton")).toBeTruthy();
    expect(screen.getByText("Spam")).toBeTruthy();
  });

  test("loading and failed loads", async () => {
    use(useUserDetails, state({ u: null, user: list(null, { loading: true }) }));
    await render(<UserDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    use(useUserDetails, state({ u: null, user: list(null) }));
    await render(<UserDetailsScreen />);
    expect(screen.getByTestId("adminUser.retryButton")).toBeTruthy();
  });
});

describe("job moderation", () => {
  const item = { id: "j1", title: "Barista", companyName: "Acme", state: "PUBLISHED", visibility: "HIDDEN", postedAt: at };
  const listState = (jobs: unknown) => ({ text: "", setText: jest.fn(), visibility: "ALL", jobs, search: jest.fn(), chooseVisibility: jest.fn() });

  test("lists postings and opens one", async () => {
    const s = listState(list([item]));
    use(useAdminJobList, s);
    await render(<JobListScreen />);
    await press("adminJobs.item.j1");
    await press("adminJobs.searchButton");
    expect(router.push).toHaveBeenCalled();
    expect(s.search).toHaveBeenCalled();
    use(useAdminJobList, listState(list([])));
    await render(<JobListScreen />);
    expect(screen.getByTestId("adminJobs.empty")).toBeTruthy();
  });

  const j = { ...item, visibility: "VISIBLE", city: null, salary: null, schedule: null, deadline: at, description: "", requirements: "", history: [] as object[] };
  const state = (over: object) => ({ job: list(j), j, busy: false, sheet: true, setSheet: jest.fn(), openSheet: jest.fn(), category: null, setCategory: jest.fn(), note: "", setNote: jest.fn(), reason: "", setReason: jest.fn(), fieldError: undefined, error: null, success: null, send: jest.fn(), ...over });

  test("hides a visible job with a category", async () => {
    const s = state({});
    use(useJobModeration, s);
    await render(<JobModerationScreen />);
    await press("adminJob.hideButton");
    await press("adminJob.category.FRAUD");
    await press("adminJob.confirmButton");
    await press("adminJob.cancelButton");
    expect(s.openSheet).toHaveBeenCalled();
    expect(s.setCategory).toHaveBeenCalledWith("FRAUD");
    expect(s.send).toHaveBeenCalled();
  });

  test("restores a hidden job and shows its history", async () => {
    const hidden = { ...j, visibility: "HIDDEN", history: [{ action: "HIDE", reason: "Fraud", adminEmail: "x@y.com", changedAt: at }] };
    use(useJobModeration, state({ j: hidden, job: list(hidden, { error: "stale" }) }));
    await render(<JobModerationScreen />);
    expect(screen.getByTestId("adminJob.restoreButton")).toBeTruthy();
    expect(screen.getByTestId("adminJob.reason")).toBeTruthy();
    expect(screen.getByText("Fraud")).toBeTruthy();
  });

  test("loading and failed loads", async () => {
    use(useJobModeration, state({ j: null, job: list(null, { loading: true }) }));
    await render(<JobModerationScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    use(useJobModeration, state({ j: null, job: list(null, { error: "Gone" }) }));
    await render(<JobModerationScreen />);
    expect(screen.getByTestId("adminJob.retryButton")).toBeTruthy();
  });
});

describe("company verification", () => {
  const item = { id: "v1", companyName: "Acme", businessName: "Acme Ltd", status: "PENDING", submittedAt: at };

  test("lists requests and opens one", async () => {
    use(useVerificationList, { status: "PENDING", requests: list([item]), choose: jest.fn() });
    await render(<VerificationListScreen />);
    await press("adminVerifications.item.v1");
    expect(router.push).toHaveBeenCalled();
    use(useVerificationList, { status: "ALL", requests: list([]), choose: jest.fn() });
    await render(<VerificationListScreen />);
    expect(screen.getByTestId("adminVerifications.empty")).toBeTruthy();
  });

  const company = { name: null, city: null, contactEmail: null, website: null, phone: null, industry: null, description: null };
  const r = { ...item, businessReference: "123", reviewNote: null, reviewerEmail: null, company, history: [{ id: "h1", status: "REJECTED", businessName: "Old", reviewNote: "No record", reviewedAt: at, submittedAt: at }] };
  const state = (over: object) => ({ request: list(r), r, busy: false, sheet: "VERIFIED", setSheet: jest.fn(), open: jest.fn(), note: "", setNote: jest.fn(), noteMessage: undefined, error: null, success: null, send: jest.fn(), ...over });

  test("opens both decisions and sends one", async () => {
    const s = state({});
    use(useVerificationDetails, s);
    await render(<VerificationDetailsScreen />);
    await press("adminVerification.verifyButton");
    await press("adminVerification.rejectButton");
    await press("adminVerification.confirmButton");
    await press("adminVerification.cancelButton");
    expect(s.open).toHaveBeenNthCalledWith(1, "VERIFIED");
    expect(s.open).toHaveBeenNthCalledWith(2, "REJECTED");
    expect(s.send).toHaveBeenCalled();
  });

  test("a decided request has no buttons and shows the reviewer", async () => {
    const done = { ...r, status: "REJECTED", reviewNote: "Not found", reviewerEmail: "x@y.com" };
    use(useVerificationDetails, state({ r: done, request: list(done, { error: "stale" }), sheet: "REJECTED" }));
    await render(<VerificationDetailsScreen />);
    expect(screen.queryByTestId("adminVerification.verifyButton")).toBeNull();
    expect(screen.getByText("x@y.com")).toBeTruthy();
  });

  test("loading and failed loads", async () => {
    use(useVerificationDetails, state({ r: null, request: list(null, { loading: true }) }));
    await render(<VerificationDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    use(useVerificationDetails, state({ r: null, request: list(null) }));
    await render(<VerificationDetailsScreen />);
    expect(screen.getByTestId("adminVerification.retryButton")).toBeTruthy();
  });
});
