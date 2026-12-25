import { fireEvent, render, screen } from "@testing-library/react-native";

import { useJobDetails } from "@/features/jobs/hooks/useJobDetails";
import { useJobsList } from "@/features/jobs/hooks/useJobsList";
import JobDetailsScreen from "@/features/jobs/screens/JobDetailsScreen";
import JobsListScreen from "@/features/jobs/screens/JobsListScreen";
import { router } from "../../../__tests__/helpers/ui";

jest.mock("expo-router", () => require("../../../__tests__/helpers/ui"));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("@/features/auth/components/SignOutButton", () => ({ SignOutButton: () => null }));
jest.mock("@/features/jobs/hooks/useJobDetails", () => ({ useJobDetails: jest.fn() }));
jest.mock("@/features/jobs/hooks/useJobsList", () => ({ useJobsList: jest.fn() }));

const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const load = (data: unknown, extra = {}) => ({ data, loading: false, error: null, reload: jest.fn(), ...extra });
const later = "2099-01-01T00:00:00Z";
const job = {
  id: "j1", title: "Barista", companyName: "Acme", companyVerified: true, city: "HCM", employmentType: "PART_TIME", workArrangement: "ON_SITE",
  salary: "5m", deadline: later, state: "PUBLISHED", visibility: "VISIBLE", acceptingApplications: true, myApplicationId: null,
  slots: ["SAT_MORNING"], companyIndustry: "Food", schedule: "Weekends", description: "Coffee", requirements: "Friendly", skills: ["English"],
};

beforeEach(() => jest.clearAllMocks());

const detail = async (data: unknown, extra = {}) => {
  (useJobDetails as jest.Mock).mockReturnValue({ job: load(data, extra) });
  await render(<JobDetailsScreen />);
};

test("an open job can be applied to", async () => {
  await detail(job);
  await press("jobDetail.applyButton");
  expect(router.push).toHaveBeenCalled();
});

test("an applied job links to the application", async () => {
  await detail({ ...job, myApplicationId: "a1", skills: [], requirements: "", slots: undefined });
  await press("jobDetail.viewApplicationButton");
  expect(router.push).toHaveBeenCalled();
});

test.each([
  [{ state: "CLOSED" }, "This job is closed and no longer accepts applications."],
  [{ visibility: "HIDDEN" }, "This job is currently unavailable."],
  [{ deadline: "2000-01-01T00:00:00Z" }, "The application deadline has passed."],
  [{}, "This job is not accepting applications."],
])("explains why Apply is off: %j", async (over, text) => {
  await detail({ ...job, acceptingApplications: false, ...over });
  expect(screen.getByText(text)).toBeTruthy();
  await press("jobDetail.applyButton");
  expect(router.push).not.toHaveBeenCalled();
});

test("job loading and failure", async () => {
  await detail(null, { loading: true });
  expect(screen.getByText("Loading…")).toBeTruthy();
  await detail(null, { error: "Gone" });
  expect(screen.getByTestId("jobDetail.retryButton")).toBeTruthy();
});

const draft = { city: "", payPeriod: "MONTH", salaryMin: "", salaryMax: "", skills: "", slots: [] };
const loadMore = jest.fn();
const state = (over: object = {}) => ({
  keyword: "", setKeyword: jest.fn(), draft, setFilter: jest.fn(() => jest.fn()), showFilters: true, openFilters: jest.fn(), closeFilters: jest.fn(),
  filterErrors: {}, activeFilters: ["City: HCM"], search: jest.fn(), applyFilters: jest.fn(), clearFilters: jest.fn(),
  jobs: load([job], { hasMore: true, loadMore, loadingMore: false, moreError: null }), ...over,
});

test("searches, filters, loads more and opens a job", async () => {
  const s = state();
  (useJobsList as jest.Mock).mockReturnValue(s);
  await render(<JobsListScreen />);
  for (const id of ["jobs.filtersToggle", "jobs.applyFiltersButton", "jobs.clearFiltersButton", "jobs.searchButton", "jobs.loadMoreButton", "jobs.item.j1", "jobs.cvsButton"]) await press(id);
  expect(s.openFilters).toHaveBeenCalled();
  expect(s.applyFilters).toHaveBeenCalled();
  expect(s.clearFilters).toHaveBeenCalled();
  expect(s.search).toHaveBeenCalled();
  expect(loadMore).toHaveBeenCalled();
  expect(router.push).toHaveBeenCalledTimes(2);
});

test("empty and loading lists", async () => {
  (useJobsList as jest.Mock).mockReturnValue(state({ showFilters: false, activeFilters: [], jobs: load([]) }));
  await render(<JobsListScreen />);
  expect(screen.getByText("No open jobs match your search.")).toBeTruthy();
  (useJobsList as jest.Mock).mockReturnValue(state({ jobs: load(null, { loading: true }) }));
  await render(<JobsListScreen />);
  expect(screen.getByText("Loading jobs…")).toBeTruthy();
});
