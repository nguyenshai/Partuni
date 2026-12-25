import { act, renderHook, waitFor } from "@testing-library/react-native";
import { searchJobs } from "@/features/jobs/api";
import { useJobsList } from "@/features/jobs/hooks/useJobsList";

jest.mock("expo-router", () => require("@/__tests__/helpers/router"));
jest.mock("@/features/jobs/api", () => ({ searchJobs: jest.fn() }));

const page = (from: number, n: number) => Array.from({ length: n }, (_, i) => ({ id: `j${from + i}` })) as never;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(searchJobs).mockImplementation(async (_params, p) => (p ? page(20, 5) : page(0, 20)));
});

async function list() {
  const view = await renderHook(() => useJobsList());
  await waitFor(() => expect(view.result.current.jobs.data).toHaveLength(20));
  return view.result;
}

test("loadMore_appendsTheNextPage", async () => {
  const hook = await list();
  expect(hook.current.jobs.hasMore).toBe(true);
  await act(() => hook.current.jobs.loadMore());
  expect(hook.current.jobs.data).toHaveLength(25);
  expect(hook.current.jobs.hasMore).toBe(false);
});

test("loadMore_failureKeepsTheRows", async () => {
  const hook = await list();
  jest.mocked(searchJobs).mockRejectedValue(new Error("offline"));
  await act(() => hook.current.jobs.loadMore());
  expect(hook.current.jobs.moreError).toBe("offline");
  expect(hook.current.jobs.data).toHaveLength(20);
});

test("filters_badSalaryIsNotSearched", async () => {
  const hook = await list();
  await act(async () => hook.current.openFilters());
  await act(async () => hook.current.setFilter("salaryMin")("abc"));
  await act(async () => hook.current.applyFilters());
  expect(hook.current.filterErrors.salaryMin).toBeTruthy();
  expect(hook.current.showFilters).toBe(true);
  expect(searchJobs).toHaveBeenCalledTimes(1);
});

test("search_usesTheKeywordAndClearFiltersSearchesAgain", async () => {
  const hook = await list();
  await act(async () => hook.current.setKeyword(" java "));
  await act(async () => hook.current.search());
  await waitFor(() => expect(searchJobs).toHaveBeenLastCalledWith({ keyword: "java" }, 0));
  await act(async () => hook.current.clearFilters());
  await act(async () => hook.current.closeFilters());
  expect(hook.current.showFilters).toBe(false);
});
