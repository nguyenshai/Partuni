import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import type { AdminJobSummary } from "@/features/admin/types";
import { formatDate, STATE_LABELS } from "@/shared/lib/format";
import { useAdminJobList, type VisibilityFilter } from "@/features/admin/hooks/useAdminJobList";

const VISIBILITY_OPTIONS: { value: VisibilityFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "VISIBLE", label: "Visible" },
  { value: "HIDDEN", label: "Hidden" },
];

function JobRow({ item }: { item: AdminJobSummary }) {
  return (
    <Pressable
      testID={`adminJobs.item.${item.id}`}
      onPress={() => router.push({ pathname: "/(admin)/jobs/[id]", params: { id: item.id } } as Href)}
    >
      <Card>
        <Text className="text-base font-semibold text-ink">{item.title || "Untitled job"}</Text>
        <Text className="mb-1 text-sm text-muted">{item.companyName}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={STATE_LABELS[item.state] ?? item.state} tone={stateTone(item.state)} />
          <StateBadge label={item.visibility === "HIDDEN" ? "Hidden" : "Visible"} tone={item.visibility === "HIDDEN" ? "red" : "green"} />
        </View>
        <Text className="text-xs text-muted">Posted: {formatDate(item.postedAt)}</Text>
      </Card>
    </Pressable>
  );
}

export default function JobListScreen() {
  const { text, setText, visibility, jobs, search, chooseVisibility } = useAdminJobList();
  return (
    <Screen>
      <PageTitle title="Job postings" subtitle="Hide postings that break the rules, restore them when they are fixed." />
      <TextField
        testID="adminJobs.search"
        label="Search"
        value={text}
        onChangeText={setText}
        placeholder="Job title or company"
        autoCorrect={false}
        returnKeyType="search"
        onSubmitEditing={search}
      />
      <Button testID="adminJobs.searchButton" title="Search" variant="secondary" onPress={search} className="mb-4" />
      <Choice testID="adminJobs.visibilityFilter" label="Visibility" options={VISIBILITY_OPTIONS} value={visibility} onChange={chooseVisibility} />

      <ErrorBanner message={jobs.error} onRetry={jobs.reload} retryTestID="adminJobs.retryButton" />
      {jobs.loading ? <Text className="mt-4 text-center text-muted">Loading job postings…</Text> : null}
      {!jobs.error && !jobs.loading && jobs.data ? (
        jobs.data.length === 0 ? (
          <Text testID="adminJobs.empty" className="mt-4 text-center text-muted">
            No job postings match these filters.
          </Text>
        ) : (
          jobs.data.map((j) => <JobRow key={j.id} item={j} />)
        )
      ) : null}
    </Screen>
  );
}
