import { fireEvent, render, screen } from "@testing-library/react-native";

import { useCompanyProfile } from "@/features/company/hooks/useCompanyProfile";
import CompanyProfileScreen from "@/features/company/screens/CompanyProfileScreen";

jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/company/hooks/useCompanyProfile", () => ({ useCompanyProfile: jest.fn() }));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const form = { name: "", description: "", city: "", contactEmail: "", website: "", phone: "", industry: "" };
const state = (over: object = {}) => ({
  company: { error: null, reload: jest.fn() }, form, complete: true, filled: true, errors: {}, message: null, success: null, saving: false,
  set: jest.fn(() => jest.fn()), save: jest.fn(), verification: null, verificationNote: null, sheet: false, setSheet: jest.fn(), openSheet: jest.fn(),
  businessName: "", setBusinessName: jest.fn(), businessReference: "", setBusinessReference: jest.fn(), vErrors: {}, vMessage: null, vBusy: false,
  submitVerification: jest.fn(), ...over,
});
const show = async (s: object) => {
  (useCompanyProfile as jest.Mock).mockReturnValue(s);
  await render(<CompanyProfileScreen />);
};

test("saves and requests verification", async () => {
  const s = state({ sheet: true });
  await show(s);
  await press("company.saveButton");
  await press("company.requestVerificationButton");
  await press("company.submitVerificationButton");
  await press("company.cancelVerificationButton");
  expect(s.save).toHaveBeenCalled();
  expect(s.openSheet).toHaveBeenCalled();
  expect(s.submitVerification).toHaveBeenCalled();
  expect(s.setSheet).toHaveBeenCalledWith(false);
});

test.each([
  ["PENDING", "company.verificationPending"],
  ["REJECTED", "company.verificationNote"],
  ["VERIFIED", "company.saveButton"],
  [null, "company.saveButton"],
])("shows the %s state", async (verification, id) => {
  await show(state({ verification, verificationNote: "No record", complete: verification !== null }));
  expect(screen.getByTestId(id)).toBeTruthy();
});

test("loading and failed loads", async () => {
  await show(state({ filled: false }));
  expect(screen.getByText("Loading…")).toBeTruthy();
  await show(state({ filled: false, company: { error: "Down", reload: jest.fn() } }));
  expect(screen.getByTestId("company.retryButton")).toBeTruthy();
});
