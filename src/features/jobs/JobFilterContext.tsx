import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";
import type { JobFilters } from "../../types/job";
import { countActiveFilters, EMPTY_JOB_FILTERS } from "./jobFilters";

/**
 * Holds the filters chosen on the Job Filters screen so the Explore screen
 * (a different screen) can use them. Provided once by explore/_layout.tsx.
 */

interface JobFilterValue {
  filters: JobFilters;
  setFilters: (filters: JobFilters) => void;
  clearFilters: () => void;
  /** How many criteria are set (0 to 3). */
  activeCount: number;
}

const JobFilterContext = createContext<JobFilterValue | null>(null);

export function JobFilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<JobFilters>(EMPTY_JOB_FILTERS);
  const clearFilters = useCallback(() => setFilters(EMPTY_JOB_FILTERS), []);

  const value = useMemo(
    () => ({ filters, setFilters, clearFilters, activeCount: countActiveFilters(filters) }),
    [filters, clearFilters],
  );

  return <JobFilterContext.Provider value={value}>{children}</JobFilterContext.Provider>;
}

export function useJobFilters(): JobFilterValue {
  const ctx = useContext(JobFilterContext);
  if (!ctx) throw new Error("useJobFilters must be used inside <JobFilterProvider>");
  return ctx;
}