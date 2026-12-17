import { listMyJobs } from "@/features/postings/api";
import { useLoad } from "@/shared/lib/useLoad";

/** UC12 My job postings: own jobs in every state, with expired flag and application count. */
export function useMyPostings() {
  const jobs = useLoad(() => listMyJobs());

  return { jobs };
}
