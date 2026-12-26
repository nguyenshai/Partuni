import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";
import {
  decideVerification,
  getAdminJob,
  getUser,
  getVerification,
  hideJob,
  listAdminJobs,
  listUsers,
  listVerifications,
  reactivateUser,
  restoreJob,
  suspendUser,
} from "@/features/admin/api";
import { useAdminJobList } from "@/features/admin/hooks/useAdminJobList";
import { useJobModeration } from "@/features/admin/hooks/useJobModeration";
import { useUserDetails } from "@/features/admin/hooks/useUserDetails";
import { useUserList } from "@/features/admin/hooks/useUserList";
import { useVerificationDetails } from "@/features/admin/hooks/useVerificationDetails";
import { useVerificationList } from "@/features/admin/hooks/useVerificationList";
import { HIDE_CATEGORIES, hideError, noteError, restoreError } from "@/features/admin/moderation";
import type { AdminJobDetail, UserDetail, VerificationDetail } from "@/features/admin/types";
import { ApiError, request } from "@/shared/api/client";

jest.mock("expo-router", () => {
  const React = jest.requireActual("react");
  return {
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => void) => React.useEffect(effect, [effect]),
  };
});

jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: jest.fn(),
}));

jest.mock("@/features/auth/context/AuthContext", () => ({
  useAuth: () => ({ session: { token: "t", role: "ADMINISTRATOR", userId: "admin-1" } }),
}));

const mockRequest = request as unknown as jest.Mock;
const mockParams = useLocalSearchParams as unknown as jest.Mock;

const visibleJob: AdminJobDetail = {
  id: "j1",
  title: "Barista",
  companyName: "Cafe",
  city: "Hue",
  description: null,
  requirements: null,
  schedule: null,
  salary: null,
  state: "PUBLISHED",
  visibility: "VISIBLE",
  postedAt: null,
  deadline: null,
  version: 3,
  history: [],
};
const hiddenJob: AdminJobDetail = { ...visibleJob, visibility: "HIDDEN", version: 4 };

const activeUser: UserDetail = {
  accountId: "u1",
  email: "a@example.com",
  role: "STUDENT",
  state: "ACTIVE",
  displayName: "An",
  createdAt: "2026-01-01T00:00:00Z",
  stateHistory: [],
};
const suspendedUser: UserDetail = { ...activeUser, state: "SUSPENDED" };

const pending: VerificationDetail = {
  id: "v1",
  companyName: "Cafe",
  businessName: "Cafe Ltd",
  businessReference: "REF-1",
  status: "PENDING",
  reviewNote: null,
  reviewerEmail: null,
  submittedAt: "2026-01-01T00:00:00Z",
  reviewedAt: null,
  version: 7,
  company: { name: null, description: null, city: null, contactEmail: null, website: null, phone: null, industry: null },
  history: [],
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

beforeEach(() => {
  mockRequest.mockReset();
  mockRequest.mockResolvedValue([]);
  mockParams.mockReset();
  mockParams.mockReturnValue({ id: "x1" });
});

describe("@/features/admin/api", () => {
  test("api lists users with all filters and with none", async () => {
    await expect(listUsers({ query: "an", role: "STUDENT", state: "ACTIVE" })).resolves.toEqual([]);
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users", { query: { query: "an", role: "STUDENT", state: "ACTIVE" } });
    await listUsers({});
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users", { query: { query: undefined, role: undefined, state: undefined } });
  });

  test("api encodes ids in every detail path", async () => {
    await getUser("a/b ?");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/a%2Fb%20%3F");
    await getAdminJob("a/b");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs/a%2Fb");
    await getVerification("a#b");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/verifications/a%23b");
  });

  test("api suspend and reactivate trim the reason and omit a blank one", async () => {
    await suspendUser("u1", "  spam  ");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/suspend", { method: "POST", body: { reason: "spam" } });
    await suspendUser("u1", "   ");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/suspend", { method: "POST", body: {} });
    await reactivateUser("u1");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/reactivate", { method: "POST", body: {} });
    await reactivateUser("u1", " ok ");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/reactivate", { method: "POST", body: { reason: "ok" } });
  });

  test("api leaves the 500 character limit to the server", async () => {
    const long = "a".repeat(501);
    await suspendUser("u1", long);
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/suspend", { method: "POST", body: { reason: long } });
  });

  test("api lists jobs and verifications with their filters", async () => {
    await listAdminJobs({ keyword: "bar", visibility: "HIDDEN" });
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs", { query: { keyword: "bar", visibility: "HIDDEN" } });
    await listVerifications("REJECTED");
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/verifications", { query: { status: "REJECTED" } });
    await listVerifications();
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/verifications", { query: { status: undefined } });
  });

  test("api hide sends a trimmed note only when there is one", async () => {
    await hideJob("j1", "FRAUD", "  scam ", 0);
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs/j1/hide", {
      method: "POST",
      body: { category: "FRAUD", note: "scam", version: 0 },
    });
    await hideJob("j1", "MISLEADING", " \n ", 2);
    expect(mockRequest.mock.calls[1][1].body).toStrictEqual({ category: "MISLEADING", version: 2 });
  });

  test("api restore and decision trim their text, even to empty", async () => {
    await restoreJob("j1", "  fixed ", 5);
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs/j1/restore", { method: "POST", body: { reason: "fixed", version: 5 } });
    await restoreJob("j1", "  ", 5);
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs/j1/restore", { method: "POST", body: { reason: "", version: 5 } });
    await decideVerification("v1", "REJECTED", " no ", 1);
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/verifications/v1/decision", {
      method: "POST",
      body: { decision: "REJECTED", note: "no", version: 1 },
    });
  });

  test("api passes request errors through", async () => {
    const failure = new ApiError(403, "Forbidden");
    mockRequest.mockRejectedValueOnce(failure);
    await expect(listUsers({})).rejects.toBe(failure);
  });
});

describe("@/features/admin/hooks/useAdminJobList", () => {
  const lastQuery = () => mockRequest.mock.calls[mockRequest.mock.calls.length - 1][1].query;

  test("useAdminJobList loads without filters", async () => {
    const { result } = await renderHook(() => useAdminJobList());
    await waitFor(() => expect(result.current.jobs.loading).toBe(false));
    expect(result.current.jobs.data).toEqual([]);
    expect(result.current.visibility).toBe("ALL");
    expect(lastQuery()).toEqual({ keyword: undefined, visibility: undefined });
  });

  test("useAdminJobList searches only on demand and combines filters", async () => {
    const { result } = await renderHook(() => useAdminJobList());
    await act(async () => result.current.setText("  bar "));
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.search());
    expect(lastQuery()).toEqual({ keyword: "bar", visibility: undefined });
    await act(async () => result.current.chooseVisibility("HIDDEN"));
    expect(result.current.visibility).toBe("HIDDEN");
    expect(lastQuery()).toEqual({ keyword: "bar", visibility: "HIDDEN" });
    await act(async () => result.current.setText("   "));
    await act(async () => result.current.search());
    expect(lastQuery()).toEqual({ keyword: undefined, visibility: "HIDDEN" });
    await act(async () => result.current.chooseVisibility("ALL"));
    expect(lastQuery()).toEqual({ keyword: undefined, visibility: undefined });
    expect(mockRequest).toHaveBeenCalledTimes(5);
  });

  test("useAdminJobList reports a load error", async () => {
    mockRequest.mockRejectedValue(new ApiError(403, "Not allowed"));
    const { result } = await renderHook(() => useAdminJobList());
    await waitFor(() => expect(result.current.jobs.error).toBe("Not allowed"));
    expect(result.current.jobs.data).toBeNull();
  });
});

describe("@/features/admin/hooks/useJobModeration", () => {
  async function load(job: AdminJobDetail) {
    mockParams.mockReturnValue({ id: "j1" });
    mockRequest.mockResolvedValueOnce(job);
    const view = await renderHook(() => useJobModeration());
    await waitFor(() => expect(view.result.current.j).toEqual(job));
    return view.result;
  }

  test("useJobModeration requires a category before hiding", async () => {
    const result = await load(visibleJob);
    await act(async () => result.current.openSheet());
    await act(async () => result.current.send());
    expect(result.current.fieldError).toBe("Choose a reason category");
    expect(result.current.sheet).toBe(true);
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.openSheet());
    expect(result.current.fieldError).toBeNull();
  });

  test("useJobModeration hides a job and resets the form", async () => {
    const result = await load(visibleJob);
    await act(async () => {
      result.current.openSheet();
      result.current.setCategory("FRAUD");
      result.current.setNote(" bad ");
    });
    mockRequest.mockResolvedValueOnce(hiddenJob);
    await act(async () => result.current.send());
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs/j1/hide", {
      method: "POST",
      body: { category: "FRAUD", note: "bad", version: 3 },
    });
    expect(result.current.j).toEqual(hiddenJob);
    expect(result.current.success).toBe("Job hidden from students.");
    expect([result.current.category, result.current.note, result.current.sheet, result.current.busy]).toEqual([null, "", false, false]);
  });

  test("useJobModeration restores a hidden job after a non-blank reason", async () => {
    const result = await load(hiddenJob);
    await act(async () => result.current.setReason("   "));
    await act(async () => result.current.send());
    expect(result.current.fieldError).toBe("Give a reason for restoring this job");
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.setReason("fixed"));
    mockRequest.mockResolvedValueOnce({ ...visibleJob, version: 5 });
    await act(async () => result.current.send());
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/jobs/j1/restore", { method: "POST", body: { reason: "fixed", version: 4 } });
    expect(result.current.j?.visibility).toBe("VISIBLE");
    expect(result.current.success).toBe("Job restored.");
    expect(result.current.reason).toBe("");
    expect(result.current.fieldError).toBeNull();
  });

  test("useJobModeration replaces the action result with freshly loaded data", async () => {
    const result = await load(hiddenJob);
    await act(async () => result.current.setReason("fixed"));
    mockRequest.mockResolvedValueOnce(visibleJob);
    await act(async () => result.current.send());
    const fresh = { ...visibleJob, version: 9 };
    mockRequest.mockResolvedValueOnce(fresh);
    await act(async () => result.current.job.reload());
    await waitFor(() => expect(result.current.j).toEqual(fresh));
  });

  test("useJobModeration reloads on a 409 conflict", async () => {
    const result = await load(visibleJob);
    await act(async () => {
      result.current.openSheet();
      result.current.setCategory("PROHIBITED");
    });
    mockRequest.mockRejectedValueOnce(new ApiError(409, "stale")).mockResolvedValueOnce(hiddenJob);
    await act(async () => result.current.send());
    await waitFor(() => expect(result.current.j).toEqual(hiddenJob));
    expect(result.current.error).toBe("This job changed since you opened it. Review it again before deciding.");
    expect(result.current.sheet).toBe(false);
    expect(result.current.success).toBeNull();
    expect(mockRequest).toHaveBeenCalledTimes(3);
  });

  test("useJobModeration shows other errors without reloading", async () => {
    const result = await load(visibleJob);
    await act(async () => {
      result.current.openSheet();
      result.current.setCategory("FRAUD");
    });
    mockRequest.mockRejectedValueOnce(new ApiError(500, "Server error"));
    await act(async () => result.current.send());
    expect(result.current.error).toBe("Server error");
    expect([result.current.sheet, result.current.busy]).toEqual([false, false]);
    expect(result.current.category).toBe("FRAUD");
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });

  test("useJobModeration ignores a double tap", async () => {
    const result = await load(visibleJob);
    await act(async () => result.current.setCategory("FRAUD"));
    const reply = deferred<AdminJobDetail>();
    mockRequest.mockReturnValueOnce(reply.promise);
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.send();
      void result.current.send();
    });
    expect(result.current.busy).toBe(true);
    expect(mockRequest).toHaveBeenCalledTimes(2);
    await act(async () => {
      reply.resolve(hiddenJob);
      await first;
    });
    expect(result.current.busy).toBe(false);
  });

  test("useJobModeration does not send before the job is loaded", async () => {
    mockRequest.mockRejectedValue(new ApiError(404, "Not found."));
    const { result } = await renderHook(() => useJobModeration());
    await waitFor(() => expect(result.current.job.error).toBe("Not found."));
    await act(async () => result.current.send());
    expect(result.current.j).toBeNull();
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  test("useJobModeration requests the text undefined when the route has no id", async () => {
    // Likely defect: a missing id is stringified and sent to the server.
    mockParams.mockReturnValue({});
    mockRequest.mockResolvedValue(visibleJob);
    const { result } = await renderHook(() => useJobModeration());
    await waitFor(() => expect(result.current.job.loading).toBe(false));
    expect(mockRequest).toHaveBeenCalledWith("/admin/jobs/undefined");
  });
});

describe("@/features/admin/hooks/useUserDetails", () => {
  async function load(user: UserDetail) {
    mockParams.mockReturnValue({ id: "u1" });
    mockRequest.mockResolvedValueOnce(user);
    const view = await renderHook(() => useUserDetails());
    await waitFor(() => expect(view.result.current.u).toEqual(user));
    return view.result;
  }

  test("useUserDetails loads the account and exposes the session", async () => {
    const result = await load(activeUser);
    expect(mockRequest).toHaveBeenCalledWith("/admin/users/u1");
    expect(result.current.session?.userId).toBe("admin-1");
    expect(result.current.sheet).toBe(false);
  });

  test("useUserDetails suspends with a reason", async () => {
    const result = await load(activeUser);
    await act(async () => {
      result.current.setSheet(true);
      result.current.setReason(" spam ");
    });
    mockRequest.mockResolvedValueOnce(suspendedUser);
    await act(async () => result.current.send(true));
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/suspend", { method: "POST", body: { reason: "spam" } });
    expect(result.current.u).toEqual(suspendedUser);
    expect(result.current.success).toBe("Account suspended.");
    expect([result.current.reason, result.current.sheet, result.current.busy]).toEqual(["", false, false]);
  });

  test("useUserDetails reactivates without sending the typed reason", async () => {
    const result = await load(suspendedUser);
    await act(async () => result.current.setReason("appeal accepted"));
    mockRequest.mockResolvedValueOnce(activeUser);
    await act(async () => result.current.send(false));
    // Likely defect: the typed reason is dropped on reactivation, so the server default is saved.
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/users/u1/reactivate", { method: "POST", body: {} });
    expect(result.current.success).toBe("Account reactivated.");
    expect(result.current.u).toEqual(activeUser);
  });

  test("useUserDetails keeps the sheet open for a reason error", async () => {
    const result = await load(activeUser);
    await act(async () => result.current.setSheet(true));
    mockRequest.mockRejectedValueOnce(new ApiError(400, "Invalid data.", { reason: "Too long" }));
    await act(async () => result.current.send(true));
    expect(result.current.sheet).toBe(true);
    expect(result.current.reasonError).toBe("Too long");
    expect(result.current.error).toBe("Invalid data.");
    expect(result.current.busy).toBe(false);
  });

  test("useUserDetails has no reason message for a 400 without fields", async () => {
    const result = await load(activeUser);
    await act(async () => result.current.setSheet(true));
    mockRequest.mockRejectedValueOnce(new ApiError(400, "Own account"));
    await act(async () => result.current.send(true));
    expect(result.current.reasonError).toBeNull();
    expect(result.current.error).toBe("Own account");
    expect(result.current.sheet).toBe(true);
  });

  test("useUserDetails reloads on a 409 conflict", async () => {
    const result = await load(activeUser);
    await act(async () => result.current.setSheet(true));
    mockRequest.mockRejectedValueOnce(new ApiError(409, "Already suspended")).mockResolvedValueOnce(suspendedUser);
    await act(async () => result.current.send(true));
    await waitFor(() => expect(result.current.u).toEqual(suspendedUser));
    expect(result.current.error).toBe("Already suspended");
    expect(result.current.sheet).toBe(false);
  });

  test("useUserDetails closes the sheet on a network error", async () => {
    const result = await load(activeUser);
    await act(async () => result.current.setSheet(true));
    mockRequest.mockRejectedValueOnce(new Error("offline"));
    await act(async () => result.current.send(true));
    expect(result.current.error).toBe("offline");
    expect(result.current.sheet).toBe(false);
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });

  test("useUserDetails ignores a double tap", async () => {
    const result = await load(activeUser);
    const reply = deferred<UserDetail>();
    mockRequest.mockReturnValueOnce(reply.promise);
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.send(true);
      void result.current.send(true);
    });
    expect(result.current.busy).toBe(true);
    expect(mockRequest).toHaveBeenCalledTimes(2);
    await act(async () => {
      reply.resolve(suspendedUser);
      await first;
    });
    expect(result.current.busy).toBe(false);
  });
});

describe("@/features/admin/hooks/useUserList", () => {
  const lastQuery = () => mockRequest.mock.calls[mockRequest.mock.calls.length - 1][1].query;

  test("useUserList searches only on demand and combines filters", async () => {
    const { result } = await renderHook(() => useUserList());
    await waitFor(() => expect(result.current.users.loading).toBe(false));
    expect(lastQuery()).toEqual({ query: undefined, role: undefined, state: undefined });
    await act(async () => result.current.setText(" an "));
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.search());
    await act(async () => result.current.chooseRole("RECRUITER"));
    await act(async () => result.current.chooseState("SUSPENDED"));
    expect(lastQuery()).toEqual({ query: "an", role: "RECRUITER", state: "SUSPENDED" });
    expect([result.current.role, result.current.state]).toEqual(["RECRUITER", "SUSPENDED"]);
    await act(async () => result.current.chooseRole("ALL"));
    await act(async () => result.current.chooseState("ALL"));
    expect(lastQuery()).toEqual({ query: "an", role: undefined, state: undefined });
  });

  test("useUserList reports a load error", async () => {
    mockRequest.mockRejectedValue(new ApiError(400, "Unknown role"));
    const { result } = await renderHook(() => useUserList());
    await waitFor(() => expect(result.current.users.error).toBe("Unknown role"));
    expect(result.current.users.data).toBeNull();
  });
});

describe("@/features/admin/hooks/useVerificationDetails", () => {
  async function load() {
    mockParams.mockReturnValue({ id: "v1" });
    mockRequest.mockResolvedValueOnce(pending);
    const view = await renderHook(() => useVerificationDetails());
    await waitFor(() => expect(view.result.current.r).toEqual(pending));
    return view.result;
  }

  test("useVerificationDetails does not send while the sheet is closed", async () => {
    const result = await load();
    await act(async () => result.current.setNote("ok"));
    await act(async () => result.current.send());
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(result.current.noteMessage).toBeNull();
  });

  test("useVerificationDetails requires a note", async () => {
    const result = await load();
    await act(async () => result.current.open("REJECTED"));
    await act(async () => result.current.setNote("  "));
    await act(async () => result.current.send());
    expect(result.current.noteMessage).toBe("Write a short review note");
    expect(result.current.sheet).toBe("REJECTED");
    expect(mockRequest).toHaveBeenCalledTimes(1);
    await act(async () => result.current.open("VERIFIED"));
    expect(result.current.noteMessage).toBeNull();
  });

  test.each([
    ["VERIFIED", "Company verified."],
    ["REJECTED", "Request rejected."],
  ] as const)("useVerificationDetails sends the %s decision", async (decision, message) => {
    const result = await load();
    await act(async () => {
      result.current.open(decision);
      result.current.setNote(" checked ");
    });
    mockRequest.mockResolvedValueOnce({ ...pending, status: decision });
    await act(async () => result.current.send());
    expect(mockRequest).toHaveBeenLastCalledWith("/admin/verifications/v1/decision", {
      method: "POST",
      body: { decision, note: "checked", version: 7 },
    });
    expect(result.current.r?.status).toBe(decision);
    expect(result.current.success).toBe(message);
    expect([result.current.sheet, result.current.note, result.current.busy]).toEqual([null, "", false]);
  });

  test("useVerificationDetails reloads on a 409 conflict", async () => {
    const result = await load();
    await act(async () => {
      result.current.open("VERIFIED");
      result.current.setNote("ok");
    });
    const fresh: VerificationDetail = { ...pending, status: "REJECTED", version: 8 };
    mockRequest.mockRejectedValueOnce(new ApiError(409, "stale")).mockResolvedValueOnce(fresh);
    await act(async () => result.current.send());
    await waitFor(() => expect(result.current.r).toEqual(fresh));
    expect(result.current.error).toBe("This request changed since you opened it. Review it again before deciding.");
    expect(result.current.sheet).toBeNull();
    expect(result.current.note).toBe("ok");
  });

  test("useVerificationDetails shows other errors", async () => {
    const result = await load();
    await act(async () => {
      result.current.open("VERIFIED");
      result.current.setNote("ok");
    });
    mockRequest.mockRejectedValueOnce(new ApiError(400, "Missing version"));
    await act(async () => result.current.send());
    expect(result.current.error).toBe("Missing version");
    expect(result.current.sheet).toBeNull();
    expect(result.current.success).toBeNull();
    expect(mockRequest).toHaveBeenCalledTimes(2);
  });

  test("useVerificationDetails ignores a double tap", async () => {
    const result = await load();
    await act(async () => {
      result.current.open("VERIFIED");
      result.current.setNote("ok");
    });
    const reply = deferred<VerificationDetail>();
    mockRequest.mockReturnValueOnce(reply.promise);
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.send();
      void result.current.send();
    });
    expect(result.current.busy).toBe(true);
    expect(mockRequest).toHaveBeenCalledTimes(2);
    await act(async () => {
      reply.resolve({ ...pending, status: "VERIFIED" });
      await first;
    });
    expect(result.current.busy).toBe(false);
  });
});

describe("@/features/admin/hooks/useVerificationList", () => {
  const lastQuery = () => mockRequest.mock.calls[mockRequest.mock.calls.length - 1][1].query;

  test("useVerificationList starts with pending and switches filters", async () => {
    const { result } = await renderHook(() => useVerificationList());
    await waitFor(() => expect(result.current.requests.loading).toBe(false));
    expect(result.current.status).toBe("PENDING");
    expect(lastQuery()).toEqual({ status: "PENDING" });
    await act(async () => result.current.choose("ALL"));
    expect(lastQuery()).toEqual({ status: undefined });
    await act(async () => result.current.choose("VERIFIED"));
    expect(result.current.status).toBe("VERIFIED");
    expect(lastQuery()).toEqual({ status: "VERIFIED" });
  });

  test("useVerificationList reports a load error", async () => {
    mockRequest.mockRejectedValue(new Error("offline"));
    const { result } = await renderHook(() => useVerificationList());
    await waitFor(() => expect(result.current.requests.error).toBe("offline"));
    expect(result.current.requests.data).toBeNull();
  });
});

describe("@/features/admin/moderation", () => {
  test("moderation offers three hide categories", () => {
    expect(HIDE_CATEGORIES).toEqual([
      { value: "MISLEADING", label: "Misleading" },
      { value: "PROHIBITED", label: "Prohibited" },
      { value: "FRAUD", label: "Fraud" },
    ]);
  });

  test("moderation requires a hide category", () => {
    expect(hideError(null)).toBe("Choose a reason category");
    expect(hideError("FRAUD")).toBeNull();
  });

  test("moderation rejects blank restore reasons and review notes", () => {
    for (const blank of ["", " ", "\n\t"]) {
      expect(restoreError(blank)).toBe("Give a reason for restoring this job");
      expect(noteError(blank)).toBe("Write a short review note");
    }
    expect(restoreError("a")).toBeNull();
    expect(noteError(" a ")).toBeNull();
  });
});

describe("@/features/admin/types", () => {
  test("types module has no runtime exports", () => {
    expect(Object.keys(jest.requireActual("@/features/admin/types"))).toEqual([]);
  });
});
