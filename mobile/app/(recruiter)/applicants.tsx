import { useLocalSearchParams } from "expo-router";
import { ApplicationList } from "@/components/ApplicationList";
export default function Applicants() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ApplicationList jobId={id} />;
}
