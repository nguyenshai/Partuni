import { Text, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { getJob } from "@/api/jobs";
import type { JobDetail } from "@/types/api";
import { ARRANGEMENT_LABELS, EMPLOYMENT_LABELS, formatDateTime } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";

/** Why Apply is not available, shown instead of the button (UC08 A2, A3). */
function unavailableReason(job: JobDetail): string {
  if (job.state === "CLOSED") return "This job is closed and no longer accepts applications.";
  if (job.visibility === "HIDDEN") return "This job is currently unavailable.";
  if (job.deadline && Date.parse(job.deadline) <= Date.now()) return "The application deadline has passed.";
  return "This job is not accepting applications.";
}

/** UC08 View job details. Apply only when acceptingApplications && !myApplicationId. */
export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useLoad(() => getJob(String(id)));

  if (job.loading && !job.data) return <Loading />;

  if (job.error || !job.data) {
    return (
      <Screen>
        <ErrorBanner message={job.error ?? "This job could not be loaded."} onRetry={job.reload} retryTestID="jobDetail.retryButton" />
      </Screen>
    );
  }

  const j = job.data;
  const expired = !!j.deadline && Date.parse(j.deadline) <= Date.now();

  return (
    <Screen>
      <Text className="text-2xl font-bold text-slate-900">{j.title ?? "Untitled job"}</Text>
      <Text className="mb-2 text-lg text-blue-700">{j.companyName ?? ""}</Text>
      <View className="mb-3 flex-row flex-wrap">
        {j.state === "CLOSED" ? <StateBadge label="Closed" tone="red" /> : null}
        {expired && j.state !== "CLOSED" ? <StateBadge label="Expired" tone="red" /> : null}
        {j.visibility === "HIDDEN" ? <StateBadge label="Unavailable" tone="gray" /> : null}
        {j.acceptingApplications ? <StateBadge label="Open" tone="green" /> : null}
      </View>

      <Card>
        <InfoRow label="Location" value={j.city} />
        <InfoRow label="Employment type" value={j.employmentType ? EMPLOYMENT_LABELS[j.employmentType] : null} />
        <InfoRow label="Work arrangement" value={j.workArrangement ? ARRANGEMENT_LABELS[j.workArrangement] : null} />
        <InfoRow label="Schedule" value={j.schedule} />
        <InfoRow label="Salary" value={j.salary ?? "Not specified"} />
        <InfoRow label="Deadline" value={formatDateTime(j.deadline)} />
        {j.companyIndustry ? <InfoRow label="Industry" value={j.companyIndustry} /> : null}
      </Card>

      <Card>
        <Text className="mb-1 text-base font-semibold text-slate-900">Required skills</Text>
        <View className="flex-row flex-wrap">
          {j.skills.length ? j.skills.map((s) => <StateBadge key={s} label={s} tone="blue" />) : <Text>—</Text>}
        </View>
      </Card>

      <Card>
        <Text className="mb-1 text-base font-semibold text-slate-900">Description</Text>
        <Text className="text-base text-slate-800">{j.description ?? "—"}</Text>
        {j.requirements ? (
          <>
            <Text className="mb-1 mt-3 text-base font-semibold text-slate-900">Requirements</Text>
            <Text className="text-base text-slate-800">{j.requirements}</Text>
          </>
        ) : null}
      </Card>

      {j.myApplicationId ? (
        <>
          <Text className="mb-2 text-sm text-slate-600">You have already applied to this job.</Text>
          <Button
            testID="jobDetail.viewApplicationButton"
            title="View my application"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: "/(student)/applications/[id]", params: { id: j.myApplicationId! } } as Href)
            }
          />
        </>
      ) : j.acceptingApplications ? (
        <Button
          testID="jobDetail.applyButton"
          title="Apply"
          onPress={() => router.push({ pathname: "/(student)/jobs/[id]/apply", params: { id: j.id } } as Href)}
        />
      ) : (
        <>
          <Text className="mb-2 text-sm text-slate-600">{unavailableReason(j)}</Text>
          <Button testID="jobDetail.applyButton" title="Apply" onPress={() => {}} disabled />
        </>
      )}
    </Screen>
  );
}
