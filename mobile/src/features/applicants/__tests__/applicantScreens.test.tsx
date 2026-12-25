import { fireEvent, render, screen } from "@testing-library/react-native";

import ApplicantDetailsScreen from "@/features/applicants/screens/ApplicantDetailsScreen";
import ApplicantsListScreen from "@/features/applicants/screens/ApplicantsListScreen";
import { useApplicantDetails } from "@/features/applicants/hooks/useApplicantDetails";
import { useApplicantsList } from "@/features/applicants/hooks/useApplicantsList";
import { router } from "../../../__tests__/helpers/ui";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/applicants/hooks/useApplicantDetails", () => ({ useApplicantDetails: jest.fn(), MAX_DECISION_MESSAGE: 500 }));
jest.mock("@/features/applicants/hooks/useApplicantsList", () => ({ useApplicantsList: jest.fn() }));

const use = (hook: unknown, value: object) => (hook as jest.Mock).mockReturnValue(value);
const load = (data: unknown, extra = {}) => ({ data, loading: false, error: null, reload: jest.fn(), ...extra });
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const at = "2026-12-01T03:00:00Z";

const profile = { fullName: "An", contactEmail: "a@b.com", phone: "0901234567", education: null, skills: null, experience: null, availability: null };
const a = { applicationId: "a1", jobTitle: "Barista", status: "PENDING", submittedAt: at, coverNote: "", submittedProfile: profile, portfolioLinks: [{ label: "", url: "https://x.y" }], cv: { displayName: "CV An", sizeBytes: 100 }, history: [] };
const state = (over: object = {}) => ({ app: load(a), busy: null, message: "", setMessage: jest.fn(), messageError: undefined, error: null, success: null, linkError: null, a, openCv: jest.fn(), step: "details", setStep: jest.fn(), choice: null, setChoice: jest.fn(), send: jest.fn(), openLink: jest.fn(), ...over });
const show = async (s: object) => {
  use(useApplicantDetails, s);
  await render(<ApplicantDetailsScreen />);
};

test("contacts the candidate, opens the CV and starts a decision", async () => {
  const s = state();
  await show(s);
  for (const id of ["applicant.openCvButton", "applicant.emailButton", "applicant.callButton", "applicant.updateStatusButton"]) await press(id);
  await fireEvent.press(screen.getByText("https://x.y"));
  expect(s.openCv).toHaveBeenCalledWith("a1", "CV An");
  expect(s.openLink).toHaveBeenCalledTimes(3);
  expect(s.setStep).toHaveBeenCalledWith("choose");
});

test("says when there is no contact, and shows a stale-load error", async () => {
  const none = { ...a, status: "ACCEPTED", submittedProfile: { ...profile, contactEmail: "", phone: null } };
  await show(state({ a: none, app: load(none, { error: "stale" }) }));
  expect(screen.getByTestId("applicant.noContact")).toBeTruthy();
  expect(screen.queryByTestId("applicant.updateStatusButton")).toBeNull();
});

test("chooses a status", async () => {
  const s = state({ step: "choose", choice: "ACCEPTED" });
  await show(s);
  for (const id of ["applicant.acceptButton", "applicant.rejectButton", "applicant.continueButton", "applicant.cancelButton"]) await press(id);
  expect(s.setChoice).toHaveBeenCalledWith("REJECTED");
  expect(s.setStep).toHaveBeenCalledWith("confirm");
});

test.each([["ACCEPTED", "", "No message to the candidate."], ["REJECTED", "Sorry", "Message: Sorry"]])("confirms %s", async (choice, message, text) => {
  const s = state({ step: "confirm", choice, message });
  await show(s);
  expect(screen.getByText(text)).toBeTruthy();
  await press("applicant.confirmButton");
  await press("applicant.backButton");
  expect(s.send).toHaveBeenCalledWith(choice);
});

test("loading and failed loads", async () => {
  await show(state({ a: null, app: load(null, { loading: true }) }));
  expect(screen.getByText("Loading…")).toBeTruthy();
  await show(state({ a: null, app: load(null) }));
  expect(screen.getByTestId("applicant.retryButton")).toBeTruthy();
});

test("list opens an applicant, loads more and shows both empty texts", async () => {
  const loadMore = jest.fn();
  const item = { applicationId: "a1", applicantName: "An", submittedAt: at, status: "PENDING" };
  const base = { jobTitle: "Barista", filter: "ALL", forbidden: false, choose: jest.fn() };
  use(useApplicantsList, { ...base, list: load([item], { hasMore: true, loadMore, loadingMore: false, moreError: null }) });
  await render(<ApplicantsListScreen />);
  await press("applicants.item.a1");
  await press("applicants.loadMoreButton");
  expect(router.push).toHaveBeenCalled();
  expect(loadMore).toHaveBeenCalled();
  for (const filter of ["ALL", "PENDING"]) {
    use(useApplicantsList, { ...base, filter, list: load([]) });
    await render(<ApplicantsListScreen />);
    expect(screen.getByTestId("applicants.empty")).toBeTruthy();
  }
});
