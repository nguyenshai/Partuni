import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams, type Href } from "expo-router";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { ApiError } from "@/shared/api/client";
import { listApplicants } from "@/api/recruiterApplications";
import type { ApplicantSummary, ApplicationStatus } from "@/types/api";
import { formatDateTime, STATUS_LABELS } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";

type Filter = "ALL" | ApplicationStatus;

const FILTER_OPTIONS: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
];

/** UC13 Applicants of one own job, newest first, with an optional status filter. */
export default function ApplicantsList() {
  const { jobId, jobTitle } = useLocalSearchParams<{ jobId: string; jobTitle?: string }>();
  const [filter, setFilter] = useState<Filter>("ALL");
  // Read by the loader below, so reload() always uses the latest choice.
  const applied = useRef<Filter>("ALL");
  // A 403 (another recruiter's job) cannot be fixed by retrying, so Retry is hidden.
  const [forbidden, setForbidden] = useState(false);
  const list = useLoad(async () => {
    setForbidden(false);
    try {
      return await listApplicants(String(jobId), applied.current === "ALL" ? undefined : applied.current);
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) setForbidden(true);
      throw e;
    }
  });

  function choose(value: Filter) {
    setFilter(value);
    applied.current = value;
    list.reload();
  }

  return (
    <>
      <Stack.Screen options={{ title: jobTitle ? String(jobTitle) : "Applicants" }} />
      <Screen>
        <Choice testID="applicants.statusFilter" label="Status" options={FILTER_OPTIONS} value={filter} onChange={choose} />

        <ErrorBanner message={list.error} onRetry={forbidden ? undefined : list.reload} retryTestID="applicants.retryButton" />
        {list.loading ? <Text className="mt-4 text-center text-slate-500">Loading applicants…</Text> : null}

        {!list.error && !list.loading && list.data ? (
          list.data.length === 0 ? (
            <Text testID="applicants.empty" className="mt-4 text-center text-slate-500">
              {filter === "ALL" ? "No one has applied to this job yet." : "No applications with this status."}
            </Text>
          ) : (
            list.data.map((a) => <ApplicantRow key={a.applicationId} item={a} />)
          )
        ) : null}
      </Screen>
    </>
  );
}

function ApplicantRow({ item }: { item: ApplicantSummary }) {
  return (
    <Pressable
      testID={`applicants.item.${item.applicationId}`}
      onPress={() =>
        router.push({ pathname: "/(recruiter)/applicants/[id]", params: { id: item.applicationId } } as Href)
      }
    >
      <Card>
        <Text className="mb-1 text-lg font-semibold text-slate-900">{item.applicantName}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={STATUS_LABELS[item.status] ?? item.status} tone={stateTone(item.status)} />
        </View>
        <Text className="text-xs text-slate-500">Submitted: {formatDateTime(item.submittedAt)}</Text>
      </Card>
    </Pressable>
  );
}
