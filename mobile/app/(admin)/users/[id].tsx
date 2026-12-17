import { useEffect, useRef, useState } from "react";
import { Alert, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { getUser, reactivateUser, suspendUser } from "@/api/admin";
import { useAuth } from "@/features/auth/context/AuthContext";
import type { UserDetail } from "@/types/api";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";
import { MAX_REASON } from "@/shared/lib/validation";

const ROLE_LABELS = { STUDENT: "Student", RECRUITER: "Recruiter", ADMINISTRATOR: "Admin" } as const;

/** UC17 One account: summary, state history, suspend and reactivate. */
export default function AdminUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const user = useLoad(() => getUser(String(id)));
  // The action response replaces what was loaded, so the screen shows the new state at once.
  const [changed, setChanged] = useState<UserDetail | null>(null);
  const [busy, setBusy] = useState(false);
  // Set synchronously, so a fast double tap cannot send two requests before the state updates.
  const sending = useRef(false);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fresh data (after a reload, or a change by another admin) replaces the local post-action copy.
  useEffect(() => {
    setChanged(null);
  }, [user.data]);

  const u = changed ?? user.data;

  function confirm(suspend: boolean) {
    Alert.alert(
      suspend ? "Suspend account" : "Reactivate account",
      suspend ? "Suspend this account? The user is signed out and cannot sign in." : "Reactivate this account?",
      [
        { text: "Cancel", style: "cancel" },
        { text: suspend ? "Suspend" : "Reactivate", style: suspend ? "destructive" : "default", onPress: () => send(suspend) },
      ],
    );
  }

  async function send(suspend: boolean) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    setSuccess(null);
    setReasonError(null);
    try {
      const updated = suspend ? await suspendUser(String(id), reason) : await reactivateUser(String(id));
      setChanged(updated);
      setReason("");
      setSuccess(suspend ? "Account suspended." : "Account reactivated.");
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) {
        // The state changed elsewhere: show the real state.
        setChanged(null);
        user.reload();
      } else if (e instanceof ApiError && e.status === 400) {
        setReasonError(fieldErrors(e).reason ?? null);
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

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
