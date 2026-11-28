import type { Option } from "../../types/common";
import type { EmploymentType, WorkArrangement } from "../../types/job";

/** Choices shown on the Job Filters screen, and the labels used on cards. */

export const EMPLOYMENT_TYPE_OPTIONS: Option<EmploymentType>[] = [
  { value: "PART_TIME", label: "Part-time" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "FULL_TIME", label: "Full-time" },
];

export const WORK_ARRANGEMENT_OPTIONS: Option<WorkArrangement>[] = [
  { value: "ON_SITE", label: "On-site" },
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
];

// Fixed list for now. Later it can come from the backend.
export const CITY_OPTIONS: Option<string>[] = ["Ho Chi Minh City", "Ha Noi", "Da Nang", "Can Tho"].map((city) => ({
  value: city,
  label: city,
}));

/** Label for a value, or the raw value if it is unknown. */
export function labelOf<T extends string>(options: Option<T>[], value: T): string {
  return options.find((o) => o.value === value)?.label ?? value;
}