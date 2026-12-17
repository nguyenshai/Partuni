import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { getUser, reactivateUser, suspendUser } from "@/features/admin/api";
import { useAuth } from "@/features/auth/context/AuthContext";
import type { UserDetail } from "@/features/admin/types";
import { useLoad } from "@/shared/lib/useLoad";

/** UC17 One account: summary, state history, suspend and reactivate. */
export function useUserDetails() {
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

  return { session, user, busy, reason, setReason, reasonError, error, success, u, confirm };
}
