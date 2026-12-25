import { act, renderHook, waitFor } from "@testing-library/react-native";
import { getCompany, requestVerification, saveCompany } from "@/features/company/api";
import { useCompanyProfile } from "@/features/company/hooks/useCompanyProfile";
import { ApiError } from "@/shared/api/client";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/features/company/api", () => ({ getCompany: jest.fn(), saveCompany: jest.fn(), requestVerification: jest.fn() }));

const company = {
  name: "Cafe", description: "Coffee", city: "HCMC", contactEmail: "a@b.com",
  website: null, phone: null, industry: null, complete: true, verificationStatus: null, verificationNote: null,
} as never;

async function profile() {
  const view = await renderHook(() => useCompanyProfile());
  await waitFor(() => expect(view.result.current.filled).toBe(true));
  return view.result;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(getCompany).mockResolvedValue(company);
});

test("load_fillsTheForm", async () => {
  const hook = await profile();
  expect(hook.current.form.name).toBe("Cafe");
  expect(hook.current.complete).toBe(true);
});

test("save_missingFieldsAreNotSent", async () => {
  const hook = await profile();
  for (const key of ["name", "description", "city", "contactEmail"] as const) {
    await act(async () => hook.current.set(key)(" "));
  }
  await act(async () => hook.current.set("phone")("123"));
  await act(() => hook.current.save());
  expect(Object.keys(hook.current.errors).sort()).toEqual(["city", "contactEmail", "description", "name", "phone"]);
  expect(saveCompany).not.toHaveBeenCalled();
});

test("save_sendsTrimmedValues", async () => {
  jest.mocked(saveCompany).mockResolvedValue(company);
  const hook = await profile();
  await act(async () => hook.current.set("name")(" Cafe 2 "));
  await act(() => hook.current.save());
  expect(saveCompany).toHaveBeenCalledWith(expect.objectContaining({ name: "Cafe 2", website: null, phone: null }));
  expect(hook.current.success).toBe("Company profile saved.");
});

test("save_failureKeepsTheTypedText", async () => {
  jest.mocked(saveCompany).mockRejectedValue(new ApiError(400, "Invalid", { website: "Bad link" }));
  const hook = await profile();
  await act(async () => hook.current.set("website")("nope"));
  await act(() => hook.current.save());
  expect(hook.current.form.website).toBe("nope");
  expect(hook.current.errors.website).toBe("Bad link");
});

test("verification_needsBothFieldsThenBecomesPending", async () => {
  jest.mocked(requestVerification).mockResolvedValue(undefined as never);
  const hook = await profile();
  await act(async () => hook.current.openSheet());
  expect(hook.current.businessName).toBe("Cafe");
  await act(() => hook.current.submitVerification());
  expect(hook.current.vErrors.businessReference).toBeTruthy();
  expect(requestVerification).not.toHaveBeenCalled();
  await act(async () => hook.current.setBusinessReference("0101"));
  await act(() => hook.current.submitVerification());
  expect(hook.current.verification).toBe("PENDING");
  expect(hook.current.sheet).toBe(false);
});

test("verification_failureKeepsTheSheetOpen", async () => {
  jest.mocked(requestVerification).mockRejectedValue(new ApiError(409, "Already pending"));
  const hook = await profile();
  await act(async () => hook.current.openSheet());
  await act(async () => hook.current.setBusinessReference("0101"));
  await act(() => hook.current.submitVerification());
  expect(hook.current.vMessage).toBe("Already pending");
  expect(hook.current.sheet).toBe(true);
});
