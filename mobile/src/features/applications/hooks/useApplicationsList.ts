import { useRef, useState } from "react";
import { listApplications } from "@/features/applications/api";
import type { ApplicationStatus } from "@/shared/types/api";
import { useLoad } from "@/shared/lib/useLoad";

export type Filter = "ALL" | ApplicationStatus;

/** UC10 My applications: the student's applications with an optional status filter. */
export function useApplicationsList() {
  const [filter, setFilter] = useState<Filter>("ALL");
  // Read by the loader below, so reload() always uses the latest choice.
  const applied = useRef<Filter>("ALL");
  const apps = useLoad(() => listApplications(applied.current === "ALL" ? undefined : applied.current));
  function choose(value: Filter) {
    setFilter(value);
    applied.current = value;
    apps.reload();
  }

  return { filter, apps, choose };
}
