import { useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ApiError } from "@/shared/api/client";
import { listApplicants } from "@/features/applicants/api";
import type { ApplicationStatus } from "@/shared/types/api";
import { usePagedLoad } from "@/shared/lib/usePagedLoad";

export type Filter = "ALL" | ApplicationStatus;

/** UC13 Applicants of one own job, newest first, with an optional status filter. */
export function useApplicantsList() {
  const { jobId, jobTitle } = useLocalSearchParams<{ jobId: string; jobTitle?: string }>();
  const [filter, setFilter] = useState<Filter>("ALL");
  // Read by the loader below, so reload() always uses the latest choice.
  const applied = useRef<Filter>("ALL");
  // A 403 (another recruiter's job) cannot be fixed by retrying, so Retry is hidden.
  const [forbidden, setForbidden] = useState(false);
  const list = usePagedLoad(async (page) => {
    setForbidden(false);
    try {
      return await listApplicants(String(jobId), applied.current === "ALL" ? undefined : applied.current, page);
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) setForbidden(true);
      throw e;
    }
  }, (a) => a.applicationId);
  function choose(value: Filter) {
    setFilter(value);
    applied.current = value;
    list.reset();
  }

  return { jobTitle, filter, forbidden, list, choose };
}
