import type { JobSearchParams } from "@/features/jobs/types";
import type { PayPeriod } from "@/shared/types/api";
import { sortSlots } from "@/shared/lib/slots";
import { parseMoney, parseSkills } from "@/shared/lib/validation";

/** What the student typed in the filter sheet (UC07). */
export type FilterForm = { city: string; salaryMin: string; salaryMax: string; payPeriod: PayPeriod; skills: string; slots: string[] };

export const EMPTY_FILTERS: FilterForm = { city: "", salaryMin: "", salaryMax: "", payPeriod: "MONTH", skills: "", slots: [] };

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
  const unit = f.payPeriod === "HOUR" ? "VND/hour" : "VND";
  if (min !== undefined) {
    params.salaryMin = min;
    chips.push(`From ${min.toLocaleString("vi-VN")} ${unit}`);
  }
  if (max !== undefined) {
    params.salaryMax = max;
    chips.push(`Up to ${max.toLocaleString("vi-VN")} ${unit}`);
  }
  // Monthly is the server's default, and a period means nothing without a salary bound.
  if ((min !== undefined || max !== undefined) && f.payPeriod === "HOUR") params.payPeriod = "HOUR";
  if (tags.length) {
    params.skills = tags.join(",");
    chips.push(`Skills: ${tags.join(", ")}`);
  }
  const slots = sortSlots(f.slots);
  if (slots.length) {
    params.slots = slots.join(",");
    chips.push(`Times: ${slots.length} selected`);
  }
  return { params, chips, errors };
}
