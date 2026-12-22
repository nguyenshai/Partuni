import { Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import type { JobDetail } from "@/shared/types/api";
import { ARRANGEMENT_LABELS, EMPLOYMENT_LABELS, formatDateTime } from "@/shared/lib/format";
import { formatSlots } from "@/shared/lib/slots";
import { useJobDetails } from "@/features/jobs/hooks/useJobDetails";

/** Why Apply is not available, shown instead of the button (UC08 A2, A3). */
function unavailableReason(job: JobDetail): string {
  if (job.state === "CLOSED") return "This job is closed and no longer accepts applications.";
  if (job.visibility === "HIDDEN") return "This job is currently unavailable.";
  if (job.deadline && Date.parse(job.deadline) <= Date.now()) return "The application deadline has passed.";
  return "This job is not accepting applications.";
}

export default function JobDetailsScreen() {
  const { job } = useJobDetails();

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
  const actions = j.myApplicationId ? (
    <>
      <Text className="mb-2 text-sm text-muted">You have already applied to this job.</Text>
      <Button
        testID="jobDetail.viewApplicationButton"
        title="View my application"
        variant="secondary"
        onPress={() => router.push({ pathname: "/(student)/applications/[id]", params: { id: j.myApplicationId! } } as Href)}
      />
    </>
  ) : j.acceptingApplications ? (
    <Button
      testID="jobDetail.applyButton"
      title="Apply for this job"
      onPress={() => router.push({ pathname: "/(student)/jobs/[id]/apply", params: { id: j.id } } as Href)}
    />
  ) : (
    <>
      <Text className="mb-2 text-sm text-muted">{unavailableReason(j)}</Text>
      <Button testID="jobDetail.applyButton" title="Apply for this job" onPress={() => {}} disabled />
    </>
  );
  return (
    <Screen footer={actions}>
      <Text className="text-body text-muted">{[j.companyName, j.city].filter(Boolean).join(" · ")}</Text>
      {j.companyVerified ? <StateBadge label="Verified company" tone="green" /> : null}
      <Text className="mb-3 mt-1 text-title text-ink">{j.title ?? "Untitled job"}</Text>
      <View className="mb-3 flex-row flex-wrap">
        {j.employmentType ? <StateBadge label={EMPLOYMENT_LABELS[j.employmentType]} tone="blue" /> : null}
        {j.workArrangement ? <StateBadge label={ARRANGEMENT_LABELS[j.workArrangement]} tone="gray" /> : null}
        {j.state === "CLOSED" ? <StateBadge label="Closed" tone="red" /> : null}
        {expired && j.state !== "CLOSED" ? <StateBadge label="Expired" tone="red" /> : null}
        {j.visibility === "HIDDEN" ? <StateBadge label="Unavailable" tone="gray" /> : null}
      </View>

      <Card>
        <Text className="mb-2 text-card text-ink">Job overview</Text>
        <InfoRow label="Salary" value={j.salary ?? "Not specified"} />
        <InfoRow label="Location" value={j.city} />
        <InfoRow label="Schedule" value={j.schedule} />
        {/* A server older than this app does not send slots. */}
        {(j.slots ?? []).length ? <InfoRow label="Working times" value={formatSlots(j.slots ?? [])} /> : null}
        {j.companyIndustry ? <InfoRow label="Industry" value={j.companyIndustry} /> : null}
      </Card>

      <Card>
        {j.acceptingApplications ? <Text className="text-card text-success">Published · Accepting applications</Text> : null}
        <Text className="text-body text-muted">Apply by {formatDateTime(j.deadline)}</Text>
      </Card>

      <Text className="mb-1 mt-2 text-section text-ink">About this role</Text>
      <Text className="mb-4 text-body text-ink">{j.description ?? "—"}</Text>

      {j.requirements ? (
        <>
          <Text className="mb-1 text-section text-ink">Requirements</Text>
          <Text className="mb-4 text-body text-ink">{j.requirements}</Text>
        </>
      ) : null}

      <Text className="mb-2 text-section text-ink">Required skills</Text>
      <View className="flex-row flex-wrap">
        {j.skills.length ? j.skills.map((x) => <StateBadge key={x} label={x} tone="blue" />) : <Text>—</Text>}
      </View>
    </Screen>
  );
}
