import type { JobFilters } from "../../types/job";

export const EMPTY_JOB_FILTERS: JobFilters = {
  city: null,
  employmentType: null,
  workArrangement: null,
};

/** Number of criteria currently set (shown on the "Filters" chip). */
export function countActiveFilters(filters: JobFilters): number {
  return [filters.city, filters.employmentType, filters.workArrangement].filter((v) => v !== null).length;
}