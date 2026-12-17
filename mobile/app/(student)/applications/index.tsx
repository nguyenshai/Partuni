import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { listApplications } from "@/api/applications";
import type { ApplicationListItem, ApplicationStatus } from "@/types/api";
import { AVAILABILITY_LABELS, formatDateTime, STATUS_LABELS } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";

type Filter = "ALL" | ApplicationStatus;

const FILTER_OPTIONS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];

const EMPTY_TEXT: Record<Filter, string> = {
  ALL: "You have not applied to any jobs yet.",
  PENDING: "No pending applications.",
  ACCEPTED: "No accepted applications.",
  REJECTED: "No rejected applications.",
};

/** UC10 My applications: the student's applications with an optional status filter. */
export default function ApplicationsList() {
  const [filter, setFilter] = useState<Filter>("ALL");
  // Read by the loader below, so reload() always uses the latest choice.
  const applied = useRef<Filter>("ALL");
  const apps = useLoad(() => listApplications(applied.current === "ALL" ? undefined : applied.current));

  function choose(value: Filter) {
    setFilter(value);
    applied.current = value;
    apps.reload();
  }

  return (
    <Screen>
      <Choice testID="applications.statusFilter" label="Status" options={FILTER_OPTIONS} value={filter} onChange={choose} />

      <ErrorBanner message={apps.error} onRetry={apps.reload} retryTestID="applications.retryButton" />
      {apps.loading ? <Text className="mt-4 text-center text-slate-500">Loading applications…</Text> : null}

      {!apps.error && !apps.loading && apps.data ? (
        apps.data.length === 0 ? (
          <View>
            <Text testID="applications.empty" className="mt-4 text-center text-slate-500">
              {EMPTY_TEXT[filter]}
            </Text>
            <Button
              testID="applications.browseJobsButton"
              title="Browse jobs"
              className="mt-4"
              onPress={() => router.navigate("/(student)/jobs" as Href)}
            />
          </View>
        ) : (
          apps.data.map((a) => <ApplicationRow key={a.applicationId} item={a} />)
        )
      ) : null}
    </Screen>
  );
}

function ApplicationRow({ item }: { item: ApplicationListItem }) {
  return (
    <Pressable
      testID={`applications.item.${item.applicationId}`}
      onPress={() => router.push({ pathname: "/(student)/applications/[id]", params: { id: item.applicationId } } as Href)}
    >
      <Card>
        <Text className="text-lg font-semibold text-slate-900">{item.jobTitle ?? "Untitled job"}</Text>
        <Text className="mb-2 text-base text-blue-700">{item.companyName ?? ""}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={STATUS_LABELS[item.status] ?? item.status} tone={stateTone(item.status)} />
          <StateBadge label={AVAILABILITY_LABELS[item.jobAvailability] ?? item.jobAvailability} tone={stateTone(item.jobAvailability)} />
        </View>
        <Text className="text-xs text-slate-500">Submitted: {formatDateTime(item.submittedAt)}</Text>
      </Card>
    </Pressable>
  );
}
