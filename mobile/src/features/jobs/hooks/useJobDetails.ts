import { useLocalSearchParams } from "expo-router";
import { getJob } from "@/features/jobs/api";
import { useLoad } from "@/shared/lib/useLoad";

/** UC08 View job details. Apply only when acceptingApplications && !myApplicationId. */
export function useJobDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useLoad(() => getJob(String(id)));

  return { job };
}
