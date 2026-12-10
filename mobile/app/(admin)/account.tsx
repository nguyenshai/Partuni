import { confirmAction } from "@/lib/confirm";
import { useState } from "react";

import { useLocalSearchParams } from "expo-router";
import { getUser, updateUser } from "@/api/sprint5";
import { errorMessage } from "@/api/client";
import { formatDateTime } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { useLoad } from "@/lib/useLoad";
import { Loaded } from "@/components/Loaded";
import { InfoRow } from "@/components/Screen";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Button } from "@/components/Button";
import { TextField } from "@/components/TextField";
export default function Account() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useLoad(() => getUser(id)),
    { session } = useAuth();
  const [reason, set] = useState(""),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  async function change(action: "suspend" | "reactivate") {
    lock(true);
    fail("");
    try {
      await updateUser(id, action, reason);
      set("");
      state.reload();
    } catch (e) {
      fail(errorMessage(e));
      state.reload();
    } finally {
      lock(false);
    }
  }
  return (
    <Loaded state={state}>
      {(u) => {
        const action = u.state === "ACTIVE" ? "suspend" : "reactivate";
        return (
          <>
            <InfoRow label={u.role} value={u.email} />
            <InfoRow label={u.displayName || "Account state"} value={u.state} />
            {u.stateHistory.map((h, i) => (
              <InfoRow
                key={i}
                label={h.fromState + " → " + h.toState}
                value={[formatDateTime(h.changedAt), h.adminEmail, h.reason].join(" · ")}
              />
            ))}
            <ErrorBanner message={error} onRetry={state.reload} />
            <TextField
              label="Reason (optional)"
              maxLength={500}
              value={reason}
              onChangeText={set}
            />
            <Button
              title={
                action === "suspend" ? "Suspend account" : "Reactivate account"
              }
              loading={busy}
              disabled={session?.userId === id}
              onPress={() =>
                confirmAction(
                  "Confirm account change",
                  action + " " + u.email + "?",
                  () => change(action),
                )
              }
            />
          </>
        );
      }}
    </Loaded>
  );
}
