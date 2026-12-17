import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { HeaderButton } from "@/shared/components/HeaderButton";
import { Card, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { listMyJobs } from "@/api/recruiterJobs";
import type { RecruiterJobSummary } from "@/types/api";
import { formatDateTime, STATE_LABELS } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";

/** UC12 My job postings: own jobs in every state, with expired flag and application count. */
export default function PostingsList() {
  const jobs = useLoad(() => listMyJobs());

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View className="flex-row">
              <HeaderButton testID="recruiterJobs.companyButton" title="Company" onPress={() => router.push("/(recruiter)/company" as Href)} />
              <SignOutButton testID="recruiterJobs.signOutButton" />
            </View>
          ),
        }}
      />
      <Screen>
        <Button
          testID="recruiterJobs.createButton"
          title="Create posting"
          onPress={() => router.push("/(recruiter)/jobs/editor" as Href)}
          className="mb-4"
        />

        <ErrorBanner message={jobs.error} onRetry={jobs.reload} retryTestID="recruiterJobs.retryButton" />
        {jobs.loading && !jobs.data ? <Text className="text-center text-slate-500">Loading postings…</Text> : null}

        {!jobs.error && jobs.data ? (
          jobs.data.length === 0 ? (
            <Text className="mt-4 text-center text-slate-500">You have no job postings yet.</Text>
          ) : (
            jobs.data.map((job) => <PostingCard key={job.id} job={job} />)
          )
        ) : null}
      </Screen>
    </>
  );
}

function PostingCard({ job }: { job: RecruiterJobSummary }) {
  return (
    <Pressable testID={`recruiterJobs.item.${job.id}`} onPress={() => router.push({ pathname: "/(recruiter)/jobs/editor", params: { id: job.id } } as Href)}>
      <Card>
        <Text className="mb-1 text-lg font-semibold text-slate-900">{job.title || "Untitled draft"}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={STATE_LABELS[job.state] ?? job.state} tone={stateTone(job.state)} />
          {job.expired ? <StateBadge label="Expired" tone="amber" /> : null}
          {job.visibility === "HIDDEN" ? <StateBadge label="Hidden" tone="gray" /> : null}
        </View>
        <Text className="mt-1 text-sm text-slate-600">Deadline: {formatDateTime(job.deadline)}</Text>
        <Text className="text-sm text-slate-600">
          {job.applicationCount} application{job.applicationCount === 1 ? "" : "s"}
        </Text>
        {job.state !== "DRAFT" ? (
          // A separate Pressable inside the row: the inner press wins over the row press (open editor).
          <Button
            testID={`recruiterJobs.applicants.${job.id}`}
            title={`Applicants (${job.applicationCount})`}
            variant="secondary"
            className="mt-3"
            onPress={() =>
              router.push({ pathname: "/(recruiter)/applicants", params: { jobId: job.id, jobTitle: job.title ?? "" } } as Href)
            }
          />
        ) : null}
      </Card>
    </Pressable>
  );
}
