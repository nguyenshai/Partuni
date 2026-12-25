import { fireEvent, render, screen } from "@testing-library/react-native";

import { useJobEditor } from "@/features/postings/hooks/useJobEditor";
import { useMyPostings } from "@/features/postings/hooks/useMyPostings";
import JobEditorScreen from "@/features/postings/screens/JobEditorScreen";
import MyPostingsScreen from "@/features/postings/screens/MyPostingsScreen";
import { router } from "../../../__tests__/helpers/ui";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/auth/components/SignOutButton", () => ({ SignOutButton: () => null }));
jest.mock("@/features/postings/hooks/useJobEditor", () => ({ useJobEditor: jest.fn() }));
jest.mock("@/features/postings/hooks/useMyPostings", () => ({ useMyPostings: jest.fn() }));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const at = "2026-12-01T03:00:00Z";
const form = { title: "", description: "", requirements: "", skills: "", city: "", employmentType: null, workArrangement: null, schedule: "", slots: [], deadline: "", payPeriod: "MONTH", salaryMin: "", salaryMax: "" };
const state = (over: object = {}) => ({
  job: null, form, setForm: jest.fn(), loading: false, loadError: null, reopenDeadline: "", setReopenDeadline: jest.fn(), errors: {}, message: null,
  success: null, busy: null, setLoadCount: jest.fn(), set: jest.fn(() => jest.fn()), save: jest.fn(), publish: jest.fn(), confirmClose: jest.fn(),
  reopen: jest.fn(), confirmDelete: jest.fn(), ...over,
});
const show = async (s: object) => {
  (useJobEditor as jest.Mock).mockReturnValue(s);
  await render(<JobEditorScreen />);
};
const job = (state: string, over = {}) => ({ id: "j1", title: "Barista", state, deadline: at, visibility: "VISIBLE", acceptingApplications: false, ...over });

test("a new posting publishes or saves, and the pickers update the form", async () => {
  const s = state({ errors: { company: "Complete your company" } });
  await show(s);
  for (const id of ["jobEditor.publishButton", "jobEditor.saveDraftButton", "jobEditor.companyButton"]) await press(id);
  await press("jobEditor.employmentType.PART_TIME");
  await press("jobEditor.workArrangement.ON_SITE");
  await press("jobEditor.payPeriod.HOUR");
  await press("jobEditor.slots.SAT_MORNING");
  expect(s.publish).toHaveBeenCalled();
  expect(s.save).toHaveBeenCalled();
  expect(s.setForm).toHaveBeenCalledTimes(4);
  const updated = s.setForm.mock.calls.map(([change]) => change(form));
  expect(updated[0].employmentType).toBe("PART_TIME");
  expect(updated[3].slots).toEqual(["SAT_MORNING"]);
});

test("a draft can be deleted", async () => {
  const s = state({ job: job("DRAFT") });
  await show(s);
  await press("jobEditor.deleteButton");
  expect(s.confirmDelete).toHaveBeenCalled();
});

test("a published posting can be saved, closed and reviewed", async () => {
  const s = state({ job: job("PUBLISHED", { visibility: "HIDDEN", acceptingApplications: true }) });
  await show(s);
  for (const id of ["jobEditor.saveButton", "jobEditor.closeButton", "jobEditor.applicantsButton"]) await press(id);
  expect(s.confirmClose).toHaveBeenCalled();
  expect(router.push).toHaveBeenCalled();
});

test("a closed posting can be reopened", async () => {
  const s = state({ job: job("CLOSED") });
  await show(s);
  await press("jobEditor.reopenButton");
  expect(s.reopen).toHaveBeenCalled();
});

test("editor loading and failure", async () => {
  await show(state({ loading: true }));
  expect(screen.getByText("Loading…")).toBeTruthy();
  const s = state({ loadError: "Down" });
  await show(s);
  await press("jobEditor.retryButton");
  expect(s.setLoadCount.mock.calls[0][0](1)).toBe(2);
});

test("my postings creates, opens and reviews", async () => {
  const item = { id: "j1", title: "", state: "PUBLISHED", expired: true, visibility: "HIDDEN", moderationReason: "Fraud", deadline: at, applicationCount: 2 };
  (useMyPostings as jest.Mock).mockReturnValue({ jobs: { data: [item], loading: false, error: null, reload: jest.fn() } });
  await render(<MyPostingsScreen />);
  for (const id of ["recruiterJobs.createButton", "recruiterJobs.item.j1", "recruiterJobs.applicants.j1"]) await press(id);
  expect(router.push).toHaveBeenCalled();
  expect(screen.getByTestId("recruiterJobs.reason.j1")).toBeTruthy();
  (useMyPostings as jest.Mock).mockReturnValue({ jobs: { data: [], loading: false, error: null, reload: jest.fn() } });
  await render(<MyPostingsScreen />);
  expect(screen.getByText("You have no job postings yet.")).toBeTruthy();
});
