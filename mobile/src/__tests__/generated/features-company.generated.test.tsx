import { act, fireEvent, render, renderHook, screen, userEvent, waitFor } from "@testing-library/react-native";
import { getCompany, requestVerification, saveCompany } from "@/features/company/api";
import { useCompanyProfile } from "@/features/company/hooks/useCompanyProfile";
import CompanyProfileScreen from "@/features/company/screens/CompanyProfileScreen";
import type { CompanyRequest, CompanyResponse, VerificationResponse } from "@/features/company/types";
import { canRequestVerification, VERIFICATION_LABELS, verificationErrors } from "@/features/company/verification";
import { ApiError, request } from "@/shared/api/client";
import { PHONE_MESSAGE } from "@/shared/lib/validation";

let mockFocus: (() => void) | undefined;

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    useFocusEffect: (effect: () => void) => {
      mockFocus = effect;
      React.useEffect(effect, [effect]);
    },
  };
});

jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: jest.fn(),
}));

const mockedRequest = request as unknown as jest.Mock;

const COMPANY: CompanyResponse = {
  name: "Acme",
  description: "We make things",
  city: "Hanoi",
  contactEmail: "hr@acme.vn",
  website: "https://acme.vn",
  phone: "0901234567",
  industry: "Software",
  complete: true,
  verificationStatus: null,
  verificationNote: null,
};

const BLANK: CompanyResponse = {
  name: null,
  description: null,
  city: null,
  contactEmail: null,
  website: null,
  phone: null,
  industry: null,
  complete: false,
};

const VERIFICATION: VerificationResponse = {
  id: "v1",
  status: "PENDING",
  businessName: "Acme Ltd",
  businessReference: "0101",
  submittedAt: "2026-12-01T00:00:00Z",
};

type Reply = () => Promise<unknown>;

/** Routes the mocked `request` by method: GET loads, PUT saves, POST asks for verification. */
function serve({
  get = () => Promise.resolve(COMPANY),
  put = () => Promise.resolve(COMPANY),
  post = () => Promise.resolve(VERIFICATION),
}: { get?: Reply; put?: Reply; post?: Reply } = {}) {
  mockedRequest.mockImplementation((_path: string, options?: { method?: string }) => {
    if (options?.method === "PUT") return put();
    if (options?.method === "POST") return post();
    return get();
  });
}

const callsOf = (method: string) => mockedRequest.mock.calls.filter((call) => call[1]?.method === method);

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

beforeEach(() => {
  mockedRequest.mockReset();
  mockFocus = undefined;
});

describe("api", () => {
  test("api getCompany requests the recruiter company", async () => {
    mockedRequest.mockResolvedValue(BLANK);
    await expect(getCompany()).resolves.toEqual(BLANK);
    expect(mockedRequest).toHaveBeenCalledWith("/recruiter/company");
  });

  test("api saveCompany sends a PUT with the body", async () => {
    const body: CompanyRequest = {
      name: "Acme",
      description: "d",
      city: "c",
      contactEmail: "a@b.co",
      website: null,
      phone: null,
      industry: null,
    };
    mockedRequest.mockResolvedValue(COMPANY);
    await expect(saveCompany(body)).resolves.toEqual(COMPANY);
    expect(mockedRequest).toHaveBeenCalledWith("/recruiter/company", { method: "PUT", body });
  });

  test("api requestVerification sends a POST with the body", async () => {
    const body = { businessName: "Acme Ltd", businessReference: "0101" };
    mockedRequest.mockResolvedValue(VERIFICATION);
    await expect(requestVerification(body)).resolves.toEqual(VERIFICATION);
    expect(mockedRequest).toHaveBeenCalledWith("/recruiter/company/verification", { method: "POST", body });
  });

  test("api passes request failures to the caller", async () => {
    const error = new ApiError(409, "Already pending");
    mockedRequest.mockRejectedValue(error);
    await expect(getCompany()).rejects.toBe(error);
    await expect(requestVerification({ businessName: "a", businessReference: "b" })).rejects.toBe(error);
  });
});

describe("useCompanyProfile", () => {
  async function loaded(replies: Parameters<typeof serve>[0] = {}) {
    serve(replies);
    const hook = await renderHook(() => useCompanyProfile());
    await waitFor(() => expect(hook.result.current.filled).toBe(true));
    return hook.result;
  }

  type Result = Awaited<ReturnType<typeof loaded>>;

  async function setFields(result: Result, values: Partial<Record<keyof Result["current"]["form"], string>>) {
    await act(async () => {
      for (const [key, value] of Object.entries(values)) {
        result.current.set(key as keyof Result["current"]["form"])(value as string);
      }
    });
  }

  async function save(result: Result) {
    await act(async () => {
      await result.current.save();
    });
  }

  async function open(result: Result) {
    await act(async () => {
      result.current.openSheet();
    });
  }

  async function submit(result: Result) {
    await act(async () => {
      await result.current.submitVerification();
    });
  }

  test("useCompanyProfile fills the form from the first load", async () => {
    const result = await loaded();
    expect(result.current.form).toEqual({
      name: "Acme",
      description: "We make things",
      city: "Hanoi",
      contactEmail: "hr@acme.vn",
      website: "https://acme.vn",
      phone: "0901234567",
      industry: "Software",
    });
    expect(result.current.complete).toBe(true);
    expect(result.current.verification).toBeNull();
  });

  test("useCompanyProfile turns null and omitted fields into empty values", async () => {
    const result = await loaded({ get: () => Promise.resolve(BLANK) });
    expect(Object.values(result.current.form)).toEqual(["", "", "", "", "", "", ""]);
    expect(result.current.complete).toBe(false);
    expect(result.current.verification).toBeNull();
    expect(result.current.verificationNote).toBeNull();
  });

  test("useCompanyProfile stays unfilled after a failed load and fills after reload", async () => {
    const get = jest.fn().mockRejectedValueOnce(new ApiError(503, "Unavailable")).mockResolvedValue(COMPANY);
    serve({ get });
    const { result } = await renderHook(() => useCompanyProfile());
    await waitFor(() => expect(result.current.company.error).toBe("Unavailable"));
    expect(result.current.filled).toBe(false);
    await act(async () => {
      result.current.company.reload();
    });
    await waitFor(() => expect(result.current.filled).toBe(true));
    expect(result.current.form.name).toBe("Acme");
  });

  test("useCompanyProfile keeps edits and the old verification status on reload", async () => {
    const get = jest
      .fn()
      .mockResolvedValueOnce({ ...COMPANY, verificationStatus: "PENDING" })
      .mockResolvedValue({ ...COMPANY, name: "Server name", verificationStatus: "VERIFIED" });
    const result = await loaded({ get });
    await setFields(result, { name: "My edit" });
    await act(async () => {
      result.current.company.reload();
    });
    await waitFor(() => expect(result.current.company.data?.name).toBe("Server name"));
    expect(result.current.form.name).toBe("My edit");
    // Likely defect: an administrator's decision is not shown on reload, only after the screen is remounted.
    expect(result.current.verification).toBe("PENDING");
  });

  test("useCompanyProfile requires name, description, city and email", async () => {
    const result = await loaded({ get: () => Promise.resolve(BLANK) });
    await setFields(result, { name: "   " });
    await save(result);
    expect(result.current.errors).toEqual({
      name: "Company name is required",
      description: "Description is required",
      city: "City is required",
      contactEmail: "Contact email is required",
    });
    expect(callsOf("PUT")).toHaveLength(0);
  });

  test.each(["bad", "a@b", "a b@c.vn"])("useCompanyProfile rejects the email %s", async (contactEmail) => {
    const result = await loaded();
    await setFields(result, { contactEmail });
    await save(result);
    expect(result.current.errors).toEqual({ contactEmail: "Invalid email" });
    expect(callsOf("PUT")).toHaveLength(0);
  });

  test.each(["090123456", "09012345678", "1901234567", "+8490123456", "abc"])(
    "useCompanyProfile rejects the phone %s",
    async (phone) => {
      const result = await loaded();
      await setFields(result, { phone });
      await save(result);
      expect(result.current.errors).toEqual({ phone: PHONE_MESSAGE });
      expect(callsOf("PUT")).toHaveLength(0);
    },
  );

  test("useCompanyProfile saves trimmed values and fills from the response", async () => {
    const saved = { ...COMPANY, name: "Saved name", complete: false };
    const result = await loaded({ put: () => Promise.resolve(saved) });
    await setFields(result, {
      name: "  New  ",
      description: " Desc ",
      city: " Hue ",
      contactEmail: " a@b.co ",
      website: "   ",
      phone: "+84 (90) 123-45.67",
      industry: " IT ",
    });
    await save(result);
    expect(callsOf("PUT")[0][1].body).toEqual({
      name: "New",
      description: "Desc",
      city: "Hue",
      contactEmail: "a@b.co",
      website: null,
      phone: "+84901234567",
      industry: "IT",
    });
    expect(result.current.form.name).toBe("Saved name");
    expect(result.current.complete).toBe(false);
    expect(result.current.success).toBe("Company profile saved.");
    expect(result.current.saving).toBe(false);
  });

  test("useCompanyProfile sends null for a blank phone and industry", async () => {
    const result = await loaded();
    await setFields(result, { phone: "  ", industry: "" });
    await save(result);
    expect(callsOf("PUT")[0][1].body).toMatchObject({ phone: null, industry: null });
  });

  test("useCompanyProfile reports saving while the request is open", async () => {
    const pending = deferred<CompanyResponse>();
    const result = await loaded({ put: () => pending.promise });
    let saving!: Promise<void>;
    await act(async () => {
      saving = result.current.save();
    });
    expect(result.current.saving).toBe(true);
    await act(async () => {
      pending.resolve(COMPANY);
      await saving;
    });
    expect(result.current.saving).toBe(false);
  });

  test("useCompanyProfile shows the server message and field errors when saving fails", async () => {
    const put = () => Promise.reject(new ApiError(400, "Invalid data.", { website: "Invalid URL" }));
    const result = await loaded({ put });
    await save(result);
    expect(result.current.message).toBe("Invalid data.");
    expect(result.current.errors).toEqual({ website: "Invalid URL" });
    expect(result.current.success).toBeNull();
    expect(result.current.saving).toBe(false);
  });

  test("useCompanyProfile uses a general message for a thrown non-error", async () => {
    const result = await loaded({ put: () => Promise.reject("boom") });
    await save(result);
    expect(result.current.message).toBe("Something went wrong. Please try again.");
    expect(result.current.errors).toEqual({});
  });

  test("useCompanyProfile clears the success message when the next save is invalid", async () => {
    const result = await loaded();
    await save(result);
    expect(result.current.success).toBe("Company profile saved.");
    await setFields(result, { city: "" });
    await save(result);
    expect(result.current.success).toBeNull();
    expect(result.current.errors).toEqual({ city: "City is required" });
  });

  test("useCompanyProfile prefills the business name once", async () => {
    const result = await loaded();
    await open(result);
    expect(result.current.sheet).toBe(true);
    expect(result.current.businessName).toBe("Acme");
    await act(async () => {
      result.current.setBusinessName("Acme Ltd");
      result.current.setSheet(false);
    });
    await open(result);
    expect(result.current.businessName).toBe("Acme Ltd");
  });

  test("useCompanyProfile validates the verification form and clears errors on reopen", async () => {
    const result = await loaded();
    await submit(result);
    expect(result.current.vErrors).toEqual({
      businessName: "Registered business name is required",
      businessReference: "Business registration number is required",
    });
    expect(callsOf("POST")).toHaveLength(0);
    await open(result);
    expect(result.current.vErrors).toEqual({});
    expect(result.current.vMessage).toBeNull();
  });

  test("useCompanyProfile submits trimmed verification details", async () => {
    const get = () => Promise.resolve({ ...COMPANY, verificationStatus: "REJECTED", verificationNote: "Blurry" });
    const result = await loaded({ get });
    await open(result);
    await act(async () => {
      result.current.setBusinessName("  Acme Ltd ");
      result.current.setBusinessReference(" 0101 ");
    });
    await submit(result);
    expect(callsOf("POST")[0][1].body).toEqual({ businessName: "Acme Ltd", businessReference: "0101" });
    expect(result.current.verification).toBe("PENDING");
    expect(result.current.verificationNote).toBeNull();
    expect(result.current.sheet).toBe(false);
    expect(result.current.vBusy).toBe(false);
    expect(result.current.success).toBe("Verification requested. An administrator will review it.");
  });

  test("useCompanyProfile keeps the sheet open when verification fails", async () => {
    const post = () => Promise.reject(new ApiError(409, "Already pending", { company: "Pending" }));
    const result = await loaded({ post });
    await open(result);
    await act(async () => {
      result.current.setBusinessReference("0101");
    });
    await submit(result);
    expect(result.current.sheet).toBe(true);
    expect(result.current.vMessage).toBe("Already pending");
    expect(result.current.vErrors).toEqual({ company: "Pending" });
    expect(result.current.verification).toBeNull();
    expect(result.current.vBusy).toBe(false);
  });
});

describe("CompanyProfileScreen", () => {
  async function show(company: Partial<CompanyResponse> = {}, replies: Parameters<typeof serve>[0] = {}) {
    serve({ get: () => Promise.resolve({ ...COMPANY, ...company }), ...replies });
    await render(<CompanyProfileScreen />);
    await screen.findByTestId("company.saveButton");
  }

  async function openSheet() {
    await fireEvent.press(screen.getByTestId("company.requestVerificationButton"));
  }

  test("CompanyProfileScreen shows loading before the first answer", async () => {
    serve({ get: () => new Promise(() => {}) });
    await render(<CompanyProfileScreen />);
    expect(screen.getByText("Loading…")).toBeOnTheScreen();
    expect(screen.queryByTestId("company.saveButton")).toBeNull();
  });

  test("CompanyProfileScreen shows a load error and retries", async () => {
    const get = jest.fn().mockRejectedValueOnce(new ApiError(0, "Offline")).mockResolvedValue(COMPANY);
    serve({ get });
    await render(<CompanyProfileScreen />);
    expect(await screen.findByText("Offline")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("company.retryButton"));
    expect(await screen.findByTestId("company.saveButton")).toBeOnTheScreen();
    expect(screen.queryByText("Offline")).toBeNull();
  });

  test("CompanyProfileScreen hides a reload error once the form is filled", async () => {
    const get = jest.fn().mockResolvedValueOnce(COMPANY).mockRejectedValue(new ApiError(0, "Offline"));
    await show({}, { get });
    await act(async () => {
      mockFocus?.();
    });
    expect(get).toHaveBeenCalledTimes(2);
    // Possibly a defect: a failed reload is silent, so the user is not told the data may be stale.
    expect(screen.queryByText("Offline")).toBeNull();
    expect(screen.getByTestId("company.name").props.value).toBe("Acme");
  });

  test("CompanyProfileScreen shows a complete, unverified profile", async () => {
    await show();
    expect(screen.getByText("Profile complete")).toBeOnTheScreen();
    expect(screen.getByText("Not verified")).toBeOnTheScreen();
    expect(screen.getByTestId("company.requestVerificationButton")).toHaveTextContent("Request verification");
    expect(screen.queryByText(/are needed before you can publish/)).toBeNull();
  });

  test("CompanyProfileScreen explains an incomplete profile and hides the request button", async () => {
    await show({ complete: false });
    expect(screen.getByText("Profile incomplete")).toBeOnTheScreen();
    expect(screen.getByText(/are needed before you can publish/)).toBeOnTheScreen();
    expect(screen.queryByTestId("company.requestVerificationButton")).toBeNull();
  });

  test("CompanyProfileScreen shows the pending state", async () => {
    await show({ verificationStatus: "PENDING" });
    expect(screen.getByText("Verification pending")).toBeOnTheScreen();
    expect(screen.getByTestId("company.verificationPending")).toBeOnTheScreen();
    expect(screen.queryByTestId("company.requestVerificationButton")).toBeNull();
  });

  test("CompanyProfileScreen shows the verified state", async () => {
    await show({ verificationStatus: "VERIFIED" });
    expect(screen.getByText("Verified")).toBeOnTheScreen();
    expect(screen.getByText(/removes the badge/)).toBeOnTheScreen();
    expect(screen.queryByTestId("company.requestVerificationButton")).toBeNull();
  });

  test("CompanyProfileScreen shows the rejection note and allows another request", async () => {
    await show({ verificationStatus: "REJECTED", verificationNote: "Blurry" });
    expect(screen.getByText("Verification rejected")).toBeOnTheScreen();
    expect(screen.getByTestId("company.verificationNote")).toHaveTextContent("Reviewer note: Blurry");
    expect(screen.getByTestId("company.requestVerificationButton")).toHaveTextContent("Request verification again");
  });

  test("CompanyProfileScreen omits an empty rejection note", async () => {
    await show({ verificationStatus: "REJECTED", verificationNote: "" });
    expect(screen.queryByTestId("company.verificationNote")).toBeNull();
  });

  test("CompanyProfileScreen saves edited values", async () => {
    await show();
    await fireEvent.changeText(screen.getByTestId("company.name"), "New name");
    await fireEvent.press(screen.getByTestId("company.saveButton"));
    expect(await screen.findByText("Company profile saved.")).toBeOnTheScreen();
    expect(callsOf("PUT")[0][1].body).toMatchObject({ name: "New name" });
  });

  test("CompanyProfileScreen shows local field errors", async () => {
    await show();
    await fireEvent.changeText(screen.getByTestId("company.name"), "");
    await fireEvent.press(screen.getByTestId("company.saveButton"));
    expect(screen.getByText("Company name is required")).toBeOnTheScreen();
    expect(callsOf("PUT")).toHaveLength(0);
  });

  test("CompanyProfileScreen shows server errors from saving", async () => {
    const put = () => Promise.reject(new ApiError(400, "Invalid data.", { industry: "Too long" }));
    await show({}, { put });
    await fireEvent.press(screen.getByTestId("company.saveButton"));
    expect(await screen.findByText("Invalid data.")).toBeOnTheScreen();
    expect(screen.getByText("Too long")).toBeOnTheScreen();
  });

  test("CompanyProfileScreen disables Save while saving", async () => {
    const pending = deferred<CompanyResponse>();
    await show({}, { put: () => pending.promise });
    // userEvent, not fireEvent: fireEvent waits for the handler's promise, which stays open here.
    await userEvent.setup().press(screen.getByTestId("company.saveButton"));
    expect(screen.getByTestId("company.saveButton")).toBeDisabled();
    await act(async () => {
      pending.resolve(COMPANY);
    });
    expect(screen.getByTestId("company.saveButton")).not.toBeDisabled();
  });

  test("CompanyProfileScreen sends a verification request from the sheet", async () => {
    await show();
    await openSheet();
    expect(screen.getByTestId("company.businessName").props.value).toBe("Acme");
    await fireEvent.changeText(screen.getByTestId("company.businessReference"), "0101");
    await fireEvent.press(screen.getByTestId("company.submitVerificationButton"));
    expect(await screen.findByText("Verification pending")).toBeOnTheScreen();
    expect(screen.queryByTestId("company.businessName")).toBeNull();
    expect(callsOf("POST")[0][1].body).toEqual({ businessName: "Acme", businessReference: "0101" });
  });

  test("CompanyProfileScreen closes the sheet with Cancel and with the backdrop", async () => {
    await show();
    await openSheet();
    await fireEvent.press(screen.getByTestId("company.cancelVerificationButton"));
    expect(screen.queryByTestId("company.businessName")).toBeNull();
    await openSheet();
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(screen.queryByTestId("company.businessName")).toBeNull();
  });

  test("CompanyProfileScreen locks the sheet while the request is open", async () => {
    const pending = deferred<VerificationResponse>();
    await show({}, { post: () => pending.promise });
    await openSheet();
    await fireEvent.changeText(screen.getByTestId("company.businessReference"), "0101");
    // userEvent, not fireEvent: fireEvent waits for the handler's promise, which stays open here.
    await userEvent.setup().press(screen.getByTestId("company.submitVerificationButton"));
    expect(screen.getByTestId("company.submitVerificationButton")).toBeDisabled();
    expect(screen.getByTestId("company.cancelVerificationButton")).toBeDisabled();
    expect(screen.getByTestId("company.businessName").props.editable).toBe(false);
    await fireEvent.press(screen.getByLabelText("Close"));
    expect(screen.getByTestId("company.businessName")).toBeOnTheScreen();
    await act(async () => {
      pending.resolve(VERIFICATION);
    });
    expect(screen.queryByTestId("company.businessName")).toBeNull();
  });

  test("CompanyProfileScreen shows a general verification error in the sheet", async () => {
    await show({}, { post: () => Promise.reject(new ApiError(409, "Already pending")) });
    await openSheet();
    await fireEvent.changeText(screen.getByTestId("company.businessReference"), "0101");
    await fireEvent.press(screen.getByTestId("company.submitVerificationButton"));
    expect(await screen.findByText("Already pending")).toBeOnTheScreen();
    expect(screen.getByTestId("company.businessName")).toBeOnTheScreen();
  });

  test("CompanyProfileScreen shows field errors instead of the sheet banner", async () => {
    const post = () => Promise.reject(new ApiError(400, "Invalid data.", { businessReference: "Unknown number" }));
    await show({}, { post });
    await openSheet();
    await fireEvent.changeText(screen.getByTestId("company.businessReference"), "0101");
    await fireEvent.press(screen.getByTestId("company.submitVerificationButton"));
    expect(await screen.findByText("Unknown number")).toBeOnTheScreen();
    expect(screen.queryByText("Invalid data.")).toBeNull();
  });
});

describe("types", () => {
  test("types has no runtime exports", () => {
    expect(Object.keys(jest.requireActual("@/features/company/types"))).toEqual([]);
  });

  test("types allows a response without the verification fields", () => {
    const response: CompanyResponse = BLANK;
    expect(response.verificationStatus).toBeUndefined();
    expect(response.verificationNote).toBeUndefined();
  });
});

describe("verification", () => {
  test("verification labels every status", () => {
    expect(VERIFICATION_LABELS).toEqual({
      PENDING: "Verification pending",
      VERIFIED: "Verified",
      REJECTED: "Verification rejected",
    });
  });

  test("verification verificationErrors accepts non-blank values", () => {
    expect(verificationErrors("a", "1")).toEqual({});
  });

  test("verification verificationErrors reports each blank field", () => {
    expect(verificationErrors("  ", "1")).toEqual({ businessName: "Registered business name is required" });
    expect(verificationErrors("a", "\t\n")).toEqual({ businessReference: "Business registration number is required" });
    expect(Object.keys(verificationErrors("", ""))).toEqual(["businessName", "businessReference"]);
  });

  test.each([
    [true, null, true],
    [true, undefined, true],
    [true, "REJECTED", true],
    [true, "PENDING", false],
    [true, "VERIFIED", false],
    [false, null, false],
    [false, "REJECTED", false],
  ] as const)("verification canRequestVerification(%s, %s) is %s", (complete, status, expected) => {
    expect(canRequestVerification(complete, status)).toBe(expected);
  });
});
