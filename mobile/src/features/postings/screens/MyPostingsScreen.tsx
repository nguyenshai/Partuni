import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { HeaderButton } from "@/shared/components/HeaderButton";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import type { RecruiterJobSummary } from "@/features/postings/types";
import { formatDateTime, STATE_LABELS } from "@/shared/lib/format";
import { useMyPostings } from "@/features/postings/hooks/useMyPostings";

function PostingCard({ job }: { job: RecruiterJobSummary }) {
  return (
    <Pressable testID={`recruiterJobs.item.${job.id}`} onPress={() => router.push({ pathname: "/(recruiter)/jobs/editor", params: { id: job.id } } as Href)}>
      <Card>
        <Text className="mb-1 text-card text-ink">{job.title || "Untitled draft"}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={STATE_LABELS[job.state] ?? job.state} tone={stateTone(job.state)} />
          {job.expired ? <StateBadge label="Expired" tone="amber" /> : null}
          {job.visibility === "HIDDEN" ? <StateBadge label="Hidden" tone="gray" /> : null}
        </View>
        {job.visibility === "HIDDEN" && job.moderationReason ? (
          <Text testID={`recruiterJobs.reason.${job.id}`} className="mt-1 text-sm text-error">
            Hidden by an administrator: {job.moderationReason}
          </Text>
        ) : null}
        <Text className="mt-1 text-sm text-muted">Deadline: {formatDateTime(job.deadline)}</Text>
        <Text className="text-sm text-muted">
          {job.applicationCount} application{job.applicationCount === 1 ? "" : "s"}
        </Text>
        {job.state !== "DRAFT" ? (
          // A separate Pressable inside the row: the inner press wins over the row press (open editor).
          <Pressable
            testID={`recruiterJobs.applicants.${job.id}`}
            accessibilityRole="button"
            className="mt-1 min-h-touch justify-center self-start"
            onPress={() =>
              router.push({ pathname: "/(recruiter)/applicants", params: { jobId: job.id, jobTitle: job.title ?? "" } } as Href)
            }
          >
            <Text className="font-semibold text-primary">View applicants</Text>
          </Pressable>
        ) : null}
      </Card>
    </Pressable>
  );
}

export default function MyPostingsScreen() {
  const { jobs } = useMyPostings();

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View className="flex-row">
              <SignOutButton testID="recruiterJobs.signOutButton" />
            </View>
          ),
        }}
      />
      <Screen>
        <PageTitle title="My job listings" subtitle="Manage positions and review applicants." />
        <Button
          testID="recruiterJobs.createButton"
          title="+ Create job listing"
          onPress={() => router.push("/(recruiter)/jobs/editor" as Href)}
          className="mb-4"
        />

        <ErrorBanner message={jobs.error} onRetry={jobs.reload} retryTestID="recruiterJobs.retryButton" />
        {jobs.loading && !jobs.data ? <Text className="text-center text-muted">Loading postings…</Text> : null}

        {!jobs.error && jobs.data ? (
          jobs.data.length === 0 ? (
            <Text className="mt-4 text-center text-muted">You have no job postings yet.</Text>
          ) : (
            jobs.data.map((job) => <PostingCard key={job.id} job={job} />)
          )
        ) : null}
      </Screen>
    </>
  );
}
