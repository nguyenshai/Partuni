import { useRef, useState } from "react";
import { searchJobs } from "@/features/jobs/api";
import { EMPTY_FILTERS, toSearchParams, type FilterForm } from "@/features/jobs/filterForm";
import type { JobSearchParams } from "@/features/jobs/types";
import { usePagedLoad } from "@/shared/lib/usePagedLoad";

/** UC06 Search jobs + UC07 Filter jobs (city, salary and its pay period, skills, working slots). */
export function useJobsList() {
  const [keyword, setKeyword] = useState("");
  // `draft` is what the open sheet shows; `appliedForm` changes only on Apply or Clear (UC07 A2).
  const [draft, setDraft] = useState<FilterForm>(EMPTY_FILTERS);
  const [appliedForm, setAppliedForm] = useState<FilterForm>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [filterErrors, setFilterErrors] = useState<Record<string, string>>({});
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  // The criteria of the last search; read by the loader below.
  const applied = useRef<JobSearchParams>({});
  const jobs = usePagedLoad(
    (page) => searchJobs(applied.current, page),
    (job) => job.id,
  );

  function run(form: FilterForm) {
    const { params, chips, errors } = toSearchParams(keyword, form);
    setFilterErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setAppliedForm(form);
    setShowFilters(false);
    applied.current = params;
    setActiveFilters(chips);
    jobs.reset();
  }

  function openFilters() {
    setDraft(appliedForm);
    setFilterErrors({});
    setShowFilters(true);
  }

  const closeFilters = () => setShowFilters(false);
  const search = () => run(appliedForm);
  const applyFilters = () => run(draft);
  const clearFilters = () => {
    setDraft(EMPTY_FILTERS);
    run(EMPTY_FILTERS);
  };
  const setFilter = <K extends keyof FilterForm>(key: K) => (value: FilterForm[K]) => setDraft((d) => ({ ...d, [key]: value }));

  return { keyword, setKeyword, draft, setFilter, showFilters, openFilters, closeFilters, filterErrors, activeFilters, jobs, search, applyFilters, clearFilters };
}
