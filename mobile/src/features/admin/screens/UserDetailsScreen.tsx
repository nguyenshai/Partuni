import { Text, View } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { MAX_REASON } from "@/shared/lib/validation";
import { useUserDetails } from "@/features/admin/hooks/useUserDetails";

const ROLE_LABELS = { STUDENT: "Student", RECRUITER: "Recruiter", ADMINISTRATOR: "Admin" } as const;

export default function UserDetailsScreen() {
  const { session, user, busy, reason, setReason, reasonError, error, success, u, confirm } = useUserDetails();

  if (user.loading && !u) return <Loading />;
  if (!u) {
    return (
      <Screen>
        <ErrorBanner message={user.error ?? "The account could not be loaded."} onRetry={user.reload} retryTestID="adminUser.retryButton" />
      </Screen>
    );
  }
  const own = u.accountId === session?.userId;
  return (
    <Screen>
      <SuccessBanner message={success} />
      <ErrorBanner message={error} />
      {user.error ? <ErrorBanner message={user.error} onRetry={user.reload} retryTestID="adminUser.retryButton" /> : null}

      <Card>
        <Text className="text-xl font-bold text-slate-900">{u.email}</Text>
        <Text className="mb-3 text-base text-slate-600">{u.displayName ?? "—"}</Text>
        <View className="mb-2 flex-row">
          <StateBadge label={ROLE_LABELS[u.role] ?? u.role} tone="blue" />
          <StateBadge label={u.state === "ACTIVE" ? "Active" : "Suspended"} tone={stateTone(u.state)} />
        </View>
        <InfoRow label="Created" value={formatDate(u.createdAt)} />
      </Card>

      <Card testID="adminUser.history">
        <Text className="mb-2 text-base font-semibold text-slate-900">State history</Text>
        {u.stateHistory.length === 0 ? <Text className="text-sm text-slate-600">No state changes yet.</Text> : null}
        {u.stateHistory.map((h, i) => (
          <View key={`${h.changedAt}-${i}`} className="mb-3">
            <Text className="text-sm font-semibold text-slate-900">
              {h.fromState} → {h.toState}
            </Text>
            <Text className="text-sm text-slate-700">{h.reason}</Text>
            <Text className="text-xs text-slate-500">by {h.adminEmail}</Text>
            <Text className="text-xs text-slate-500">{formatDateTime(h.changedAt)}</Text>
          </View>
        ))}
      </Card>

      {u.state === "ACTIVE" ? (
        own ? (
          <Text testID="adminUser.ownAccount" className="text-sm text-slate-600">
            You cannot suspend your own account.
          </Text>
        ) : (
          <Card>
            <Text className="mb-2 text-base font-semibold text-slate-900">Suspend</Text>
            <TextField
              testID="adminUser.reason"
              label="Reason (optional)"
              value={reason}
              onChangeText={setReason}
              multiline
              maxLength={MAX_REASON}
              hint={'Leave empty to use "Violated app policy"'}
              error={reasonError}
              editable={!busy}
            />
            <Button testID="adminUser.suspendButton" title="Suspend" variant="danger" loading={busy} disabled={busy} onPress={() => confirm(true)} />
          </Card>
        )
      ) : (
        <Card>
          <Button testID="adminUser.reactivateButton" title="Reactivate" loading={busy} disabled={busy} onPress={() => confirm(false)} />
        </Card>
      )}
    </Screen>
  );
}
