import { useRef, useState } from "react";
import { listAdminJobs } from "@/features/admin/api";
import type { Visibility } from "@/shared/types/api";
import { useLoad } from "@/shared/lib/useLoad";

export type VisibilityFilter = "ALL" | Visibility;

/** UC18 Published jobs, newest first, with keyword and visibility filters. */
export function useAdminJobList() {
  const [text, setText] = useState("");
  const [visibility, setVisibility] = useState<VisibilityFilter>("ALL");
  // Read by the loader: typing alone does not search, only the button or submit does.
  const applied = useRef<{ keyword: string; visibility: VisibilityFilter }>({ keyword: "", visibility: "ALL" });
  const jobs = useLoad(() =>
    listAdminJobs({
      keyword: applied.current.keyword || undefined,
      visibility: applied.current.visibility === "ALL" ? undefined : applied.current.visibility,
    }),
  );
  function search() {
    applied.current = { ...applied.current, keyword: text.trim() };
    jobs.reload();
  }
  function chooseVisibility(value: VisibilityFilter) {
    setVisibility(value);
    applied.current = { ...applied.current, visibility: value };
    jobs.reload();
  }
  return { text, setText, visibility, jobs, search, chooseVisibility };
}
