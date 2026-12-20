import { Text, View } from "react-native";
import { BottomSheet } from "@/shared/components/BottomSheet";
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
  const { session, user, busy, reason, setReason, reasonError, error, success, u, sheet, setSheet, send } = useUserDetails();

  if (user.loading && !u) return <Loading />;
  if (!u) {
    return (
      <Screen>
        <ErrorBanner message={user.error ?? "The account could not be loaded."} onRetry={user.reload} retryTestID="adminUser.retryButton" />
      </Screen>
    );
  }
  const own = u.accountId === session?.userId;
  const active = u.state === "ACTIVE";
  const footer = active ? (
    own ? null : (
      <Button testID="adminUser.suspendButton" title="Suspend account" variant="danger" disabled={busy} onPress={() => setSheet(true)} />
    )
  ) : (
    <Button testID="adminUser.reactivateButton" title="Reactivate account" disabled={busy} onPress={() => setSheet(true)} />
  );
  return (
    <Screen footer={footer}>
      <SuccessBanner message={success} />
      <ErrorBanner message={error} />
      {user.error ? <ErrorBanner message={user.error} onRetry={user.reload} retryTestID="adminUser.retryButton" /> : null}

      <Card>
        <Text className="text-xl font-bold text-ink">{u.email}</Text>
        <Text className="mb-3 text-base text-muted">{u.displayName ?? "—"}</Text>
        <View className="mb-2 flex-row">
          <StateBadge label={ROLE_LABELS[u.role] ?? u.role} tone="blue" />
          <StateBadge label={u.state === "ACTIVE" ? "Active" : "Suspended"} tone={stateTone(u.state)} />
        </View>
        <InfoRow label="Created" value={formatDate(u.createdAt)} />
      </Card>

      <Card testID="adminUser.history">
        <Text className="mb-2 text-base font-semibold text-ink">State history</Text>
        {u.stateHistory.length === 0 ? <Text className="text-sm text-muted">No state changes yet.</Text> : null}
        {u.stateHistory.map((h, i) => (
          <View key={`${h.changedAt}-${i}`} className="mb-3">
            <Text className="text-sm font-semibold text-ink">
              {h.fromState} → {h.toState}
            </Text>
            <Text className="text-sm text-ink">{h.reason}</Text>
            <Text className="text-xs text-muted">by {h.adminEmail}</Text>
            <Text className="text-xs text-muted">{formatDateTime(h.changedAt)}</Text>
          </View>
        ))}
      </Card>

      {active && own ? (
        <Text testID="adminUser.ownAccount" className="text-sm text-muted">
          You cannot suspend your own account.
        </Text>
      ) : null}

      <BottomSheet visible={sheet} title={active ? "Suspend account" : "Reactivate account"} onClose={() => !busy && setSheet(false)}>
        <Text className="mb-3 text-body text-muted">
          {active ? `${u.email} is signed out and cannot sign in.` : `${u.email} can sign in again.`}
        </Text>
        {active ? (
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
        ) : null}
        <Button
          testID="adminUser.confirmButton"
          title={active ? "Suspend" : "Reactivate"}
          variant={active ? "danger" : "primary"}
          loading={busy}
          disabled={busy}
          onPress={() => send(active)}
          className="mb-3"
        />
        <Button testID="adminUser.cancelButton" title="Cancel" variant="secondary" disabled={busy} onPress={() => setSheet(false)} />
      </BottomSheet>
    </Screen>
  );
}
