import { fireEvent, render, screen } from "@testing-library/react-native";

import ApplicationDetailsScreen from "@/features/applications/screens/ApplicationDetailsScreen";
import ApplicationsListScreen from "@/features/applications/screens/ApplicationsListScreen";
import ApplyScreen from "@/features/applications/screens/ApplyScreen";
import { useApplicationDetails } from "@/features/applications/hooks/useApplicationDetails";
import { useApplicationsList } from "@/features/applications/hooks/useApplicationsList";
import { useApply } from "@/features/applications/hooks/useApply";
import { router } from "../../../__tests__/helpers/ui";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/applications/hooks/useApplicationDetails", () => ({ useApplicationDetails: jest.fn() }));
jest.mock("@/features/applications/hooks/useApplicationsList", () => ({ useApplicationsList: jest.fn() }));
jest.mock("@/features/applications/hooks/useApply", () => ({ useApply: jest.fn(), MAX_COVER_NOTE: 1000 }));

const use = (hook: unknown, value: object) => (hook as jest.Mock).mockReturnValue(value);
const load = (data: unknown, extra = {}) => ({ data, loading: false, error: null, reload: jest.fn(), ...extra });
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const at = "2026-12-01T03:00:00Z";

beforeEach(() => jest.clearAllMocks());

describe("apply", () => {
  const job = { id: "j1", title: "Barista", companyName: "Acme", deadline: at, acceptingApplications: true, myApplicationId: null as string | null };
  const cv = { id: "c1", displayName: "CV An", originalFilename: "an.pdf", sizeBytes: 2048 };
  const profile = { complete: true, fullName: "An", contactEmail: "a@b.com", phone: "", portfolioLinks: [] };
  const data = (over = {}) => ({ job, cvs: [cv], profile, ...over });
  const state = (over: object = {}) => ({ loaded: load(data()), cvId: "c1", selectedCv: cv, setCvId: jest.fn(), coverNote: "", setCoverNote: jest.fn(), step: "prepare", setStep: jest.fn(), errors: {}, message: null, notOpen: false, submitting: false, receivedId: null, review: jest.fn(), confirm: jest.fn(), ...over });
  const show = async (s: object) => {
    use(useApply, s);
    await render(<ApplyScreen />);
  };

  test("picks a CV and goes to review", async () => {
    const s = state({ errors: { cvVersionId: "Choose a CV" } });
    await show(s);
    await press("apply.cv.c1");
    await press("apply.reviewButton");
    await press("apply.manageCvsButton");
    expect(s.setCvId).toHaveBeenCalledWith("c1");
    expect(s.review).toHaveBeenCalled();
    expect(screen.getByText("Choose a CV")).toBeTruthy();
  });

  test("an empty library links to My CVs", async () => {
    await show(state({ loaded: load(data({ cvs: [] })), selectedCv: null }));
    await press("apply.goToCvsButton");
    expect(router.push).toHaveBeenCalledWith("/(student)/cvs");
  });

  test("review confirms or goes back to edit", async () => {
    const s = state({ step: "review" });
    await show(s);
    await press("apply.confirmButton");
    await press("apply.editButton");
    expect(s.confirm).toHaveBeenCalled();
    expect(s.setStep).toHaveBeenCalledWith("prepare");
  });

  test("review blocks an incomplete profile and a closed job", async () => {
    const s = state({ step: "review", loaded: load(data({ profile: { ...profile, complete: false } })), selectedCv: null });
    await show(s);
    await press("apply.confirmButton");
    await press("apply.editProfileButton");
    expect(s.confirm).not.toHaveBeenCalled();
    await show(state({ step: "review", notOpen: true }));
    await press("apply.backButton");
    expect(router.back).toHaveBeenCalled();
  });

  test("the receipt links on", async () => {
    await show(state({ receivedId: "a1" }));
    await press("apply.viewApplicationsButton");
    await press("apply.backToExploreButton");
    expect(router.dismissAll).toHaveBeenCalledTimes(2);
  });

  test("an existing application and a closed job", async () => {
    await show(state({ loaded: load(data({ job: { ...job, myApplicationId: "a1" } })) }));
    await press("apply.viewApplicationButton");
    expect(router.replace).toHaveBeenCalled();
    await show(state({ loaded: load(data({ job: { ...job, acceptingApplications: false } })) }));
    await press("apply.backButton");
    expect(router.back).toHaveBeenCalled();
  });

  test("loading and failed loads", async () => {
    await show(state({ loaded: load(null, { loading: true }) }));
    expect(screen.getByText("Loading…")).toBeTruthy();
    await show(state({ loaded: load(null) }));
    expect(screen.getByTestId("apply.retryButton")).toBeTruthy();
  });
});

describe("list and details", () => {
  const item = { applicationId: "a1", jobTitle: null, companyName: null, status: "PENDING", jobAvailability: "OPEN", submittedAt: at };

  test("opens an application or browses jobs when empty", async () => {
    use(useApplicationsList, { filter: "ALL", apps: load([item]), choose: jest.fn() });
    await render(<ApplicationsListScreen />);
    await press("applications.item.a1");
    expect(router.push).toHaveBeenCalled();
    use(useApplicationsList, { filter: "PENDING", apps: load([]), choose: jest.fn() });
    await render(<ApplicationsListScreen />);
    await press("applications.browseJobsButton");
    expect(router.navigate).toHaveBeenCalled();
  });

  const profile = { fullName: "An", contactEmail: "a@b.com", phone: null, education: null, skills: null, experience: null, availability: null };
  const details = { ...item, jobId: "j1", jobAvailability: "UNAVAILABLE", coverNote: "", submittedProfile: profile, portfolioLinks: [{ label: "", url: "https://x.y" }], cvDisplayName: "CV An", history: [] };

  test("shows the snapshot and opens the CV and the job", async () => {
    const openCv = jest.fn();
    use(useApplicationDetails, { justSubmitted: "existing", app: load(details), opening: false, cvError: null, openCv });
    await render(<ApplicationDetailsScreen />);
    await press("application.openCvButton");
    await press("application.viewJobButton");
    await press("application.backToJobsButton");
    expect(openCv).toHaveBeenCalledWith("a1", "CV An");
    expect(router.dismissTo).toHaveBeenCalled();
    expect(screen.getByText("https://x.y")).toBeTruthy();
  });

  test("loading and failed loads", async () => {
    use(useApplicationDetails, { app: load(null, { loading: true }) });
    await render(<ApplicationDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    use(useApplicationDetails, { app: load(null, { error: "Gone" }) });
    await render(<ApplicationDetailsScreen />);
    expect(screen.getByTestId("application.retryButton")).toBeTruthy();
  });
});
