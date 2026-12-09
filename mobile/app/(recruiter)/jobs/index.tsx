import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/components/Button";
import { ErrorBanner } from "@/components/ErrorBanner";
import { HeaderButton, SignOutButton } from "@/components/HeaderButton";
import { Card, Screen } from "@/components/Screen";
import { StateBadge, stateTone } from "@/components/StateBadge";
import { listMyJobs } from "@/api/recruiterJobs";
import type { RecruiterJobSummary } from "@/types/api";
import { formatDateTime, STATE_LABELS } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";

/** UC12 My job postings: own jobs in every state, with expired flag and application count. */
export default function PostingsList() {
  const jobs = useLoad(() => listMyJobs());

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View className="flex-row">
              <HeaderButton title="Company" onPress={() => router.push("/(recruiter)/company" as Href)} />
              <SignOutButton />
            </View>
          ),
        }}
      />
      <Screen>
        <Button
          title="Create posting"
          onPress={() => router.push("/(recruiter)/jobs/editor" as Href)}
          className="mb-4"
        />

        <ErrorBanner message={jobs.error} onRetry={jobs.reload} />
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
    <View><Pressable testID={"postings.job."+job.id} onPress={() => router.push({ pathname: "/(recruiter)/jobs/editor", params: { id: job.id } } as Href)}>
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
      </Card>
    </Pressable><Button title="View applicants" onPress={()=>router.push({pathname:"/(recruiter)/applicants",params:{id:job.id}} as Href)}/></View>
  );
}
