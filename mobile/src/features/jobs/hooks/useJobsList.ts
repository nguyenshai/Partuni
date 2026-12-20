import { useRef, useState } from "react";
import { searchJobs } from "@/features/jobs/api";
import type { JobSearchParams } from "@/features/jobs/types";
import { useLoad } from "@/shared/lib/useLoad";
import { parseMoney, parseSkills } from "@/shared/lib/validation";

/** UC06 Search jobs + UC07 Filter jobs (city, salary VND/month, skills). */
export function useJobsList() {
  const [keyword, setKeyword] = useState("");
  const [city, setCity] = useState("");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [skills, setSkills] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterErrors, setFilterErrors] = useState<Record<string, string>>({});
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  // The criteria of the last search; read by the loader below.
  const applied = useRef<JobSearchParams>({});
  const jobs = useLoad(() => searchJobs(applied.current));
  function search(clearFilters = false) {
    const c = clearFilters ? "" : city;
    const min = clearFilters ? undefined : parseMoney(salaryMin);
    const max = clearFilters ? undefined : parseMoney(salaryMax);
    const tags = clearFilters ? [] : parseSkills(skills);

    const errs: Record<string, string> = {};
    if (min !== undefined && Number.isNaN(min)) errs.salaryMin = "Enter a whole number of VND";
    if (max !== undefined && Number.isNaN(max)) errs.salaryMax = "Enter a whole number of VND";
    if (min !== undefined && max !== undefined && !Number.isNaN(min) && !Number.isNaN(max) && min > max) {
      errs.salaryMax = "Maximum must be greater than or equal to minimum";
    }
    setFilterErrors(errs);
    if (Object.keys(errs).length > 0) {
      setShowFilters(true);
      return;
    }

    if (clearFilters) {
      setCity("");
      setSalaryMin("");
      setSalaryMax("");
      setSkills("");
    }

    setShowFilters(false);
    applied.current = {
      keyword: keyword.trim() || undefined,
      city: c.trim() || undefined,
      salaryMin: min,
      salaryMax: max,
      skills: tags.length ? tags.join(",") : undefined,
    };
    const chips: string[] = [];
    if (applied.current.city) chips.push(`City: ${applied.current.city}`);
    if (min !== undefined) chips.push(`From ${min.toLocaleString("vi-VN")} VND`);
    if (max !== undefined) chips.push(`Up to ${max.toLocaleString("vi-VN")} VND`);
    if (tags.length) chips.push(`Skills: ${tags.join(", ")}`);
    setActiveFilters(chips);
    jobs.reload();
  }

  return { keyword, setKeyword, city, setCity, salaryMin, setSalaryMin, salaryMax, setSalaryMax, skills, setSkills, showFilters, setShowFilters, filterErrors, activeFilters, jobs, search };
}
