import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import type { ApplicantSummary } from "@/features/applicants/types";
import { formatDateTime, STATUS_LABELS } from "@/shared/lib/format";
import { useApplicantsList, type Filter } from "@/features/applicants/hooks/useApplicantsList";

const FILTER_OPTIONS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];
function ApplicantRow({ item }: { item: ApplicantSummary }) {
  return (
    <Pressable
      testID={`applicants.item.${item.applicationId}`}
      onPress={() =>
        router.push({ pathname: "/(recruiter)/applicants/[id]", params: { id: item.applicationId } } as Href)
      }
    >
      <Card>
        <Text className="mb-1 text-card text-ink">{item.applicantName}</Text>
        <Text className="mb-2 text-chip text-muted">Applied {formatDateTime(item.submittedAt)}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={STATUS_LABELS[item.status] ?? item.status} tone={stateTone(item.status)} />
        </View>
        <Text className="mt-1 font-semibold text-primary">View application</Text>
      </Card>
    </Pressable>
  );
}

export default function ApplicantsListScreen() {
  const { jobTitle, filter, forbidden, list, choose } = useApplicantsList();

  return (
    <>
      <Stack.Screen options={{ title: "" }} />
      <Screen>
        <PageTitle title="Job Applicants" subtitle={jobTitle ? String(jobTitle) : undefined} />
        <Choice testID="applicants.statusFilter" label="Status" options={FILTER_OPTIONS} value={filter} onChange={choose} />

        <ErrorBanner message={list.error} onRetry={forbidden ? undefined : list.reload} retryTestID="applicants.retryButton" />
        {list.loading ? <Text className="mt-4 text-center text-muted">Loading applicants…</Text> : null}

        {!list.error && !list.loading && list.data ? (
          list.data.length === 0 ? (
            <Text testID="applicants.empty" className="mt-4 text-center text-muted">
              {filter === "ALL" ? "No one has applied to this job yet." : "No applications with this status."}
            </Text>
          ) : (
            list.data.map((a) => <ApplicantRow key={a.applicationId} item={a} />)
          )
        ) : null}
        {!list.error && !list.loading && list.hasMore ? (
          <>
            <ErrorBanner message={list.moreError} />
            <Button testID="applicants.loadMoreButton" title="Load more" variant="secondary" onPress={list.loadMore} loading={list.loadingMore} />
          </>
        ) : null}
      </Screen>
    </>
  );
}
