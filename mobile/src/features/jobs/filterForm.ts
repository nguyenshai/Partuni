import type { JobSearchParams } from "@/features/jobs/types";
import { parseMoney, parseSkills } from "@/shared/lib/validation";

/** What the student typed in the filter sheet (UC07). */
export type FilterForm = { city: string; salaryMin: string; salaryMax: string; skills: string };

export const EMPTY_FILTERS: FilterForm = { city: "", salaryMin: "", salaryMax: "", skills: "" };

/** Turns the keyword and the form into request params, the chips to show and the field errors. */
export function toSearchParams(
  keyword: string,
  f: FilterForm,
): { params: JobSearchParams; chips: string[]; errors: Record<string, string> } {
  const min = parseMoney(f.salaryMin);
  const max = parseMoney(f.salaryMax);
  const tags = parseSkills(f.skills);

  const errors: Record<string, string> = {};
  if (min !== undefined && Number.isNaN(min)) errors.salaryMin = "Enter a whole number of VND";
  if (max !== undefined && Number.isNaN(max)) errors.salaryMax = "Enter a whole number of VND";
  if (min !== undefined && max !== undefined && !Number.isNaN(min) && !Number.isNaN(max) && min > max) {
    errors.salaryMax = "Maximum must be greater than or equal to minimum";
  }
  if (Object.keys(errors).length > 0) return { params: {}, chips: [], errors };

  const params: JobSearchParams = {};
  const chips: string[] = [];
  if (keyword.trim()) params.keyword = keyword.trim();
  if (f.city.trim()) {
    params.city = f.city.trim();
    chips.push(`City: ${params.city}`);
  }
  if (min !== undefined) {
    params.salaryMin = min;
    chips.push(`From ${min.toLocaleString("vi-VN")} VND`);
  }
  if (max !== undefined) {
    params.salaryMax = max;
    chips.push(`Up to ${max.toLocaleString("vi-VN")} VND`);
  }
  if (tags.length) {
    params.skills = tags.join(",");
    chips.push(`Skills: ${tags.join(", ")}`);
  }
  return { params, chips, errors };
}
