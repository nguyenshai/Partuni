import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import type { VerificationSummary } from "@/features/admin/types";
import { VERIFICATION_LABELS } from "@/features/company/verification";
import { formatDate } from "@/shared/lib/format";
import { useVerificationList, type VerificationFilter } from "@/features/admin/hooks/useVerificationList";

const STATUS_OPTIONS: { value: VerificationFilter; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "VERIFIED", label: "Verified" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ALL", label: "All" },
];

function RequestRow({ item }: { item: VerificationSummary }) {
  const tone = item.status === "VERIFIED" ? "green" : item.status === "PENDING" ? "amber" : "red";
  return (
    <Pressable
      testID={`adminVerifications.item.${item.id}`}
      onPress={() => router.push({ pathname: "/(admin)/verifications/[id]", params: { id: item.id } } as Href)}
    >
      <Card>
        <Text className="text-base font-semibold text-ink">{item.companyName}</Text>
        <Text className="mb-1 text-sm text-muted">Registered as: {item.businessName}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={VERIFICATION_LABELS[item.status] ?? item.status} tone={tone} />
        </View>
        <Text className="text-xs text-muted">Requested: {formatDate(item.submittedAt)}</Text>
      </Card>
    </Pressable>
  );
}

export default function VerificationListScreen() {
  const { status, requests, choose } = useVerificationList();
  return (
    <Screen>
      <PageTitle title="Company verification" subtitle="Compare each request with the business registry, then decide." />
      <Choice testID="adminVerifications.statusFilter" label="Status" options={STATUS_OPTIONS} value={status} onChange={choose} />

      <ErrorBanner message={requests.error} onRetry={requests.reload} retryTestID="adminVerifications.retryButton" />
      {requests.loading ? <Text className="mt-4 text-center text-muted">Loading requests…</Text> : null}
      {!requests.error && !requests.loading && requests.data ? (
        requests.data.length === 0 ? (
          <Text testID="adminVerifications.empty" className="mt-4 text-center text-muted">
            No requests with this status.
          </Text>
        ) : (
          requests.data.map((r) => <RequestRow key={r.id} item={r} />)
        )
      ) : null}
    </Screen>
  );
}
