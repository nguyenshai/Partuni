import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ApiError, errorMessage } from "@/shared/api/client";
import { decideVerification, getVerification } from "@/features/admin/api";
import { noteError } from "@/features/admin/moderation";
import type { VerificationDecisionValue, VerificationDetail } from "@/features/admin/types";
import { useLoad } from "@/shared/lib/useLoad";

/** UC19 One request: compare, then Verify or Reject with a note. A stale version (409) reloads the request. */
export function useVerificationDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = useLoad(() => getVerification(String(id)));
  const [changed, setChanged] = useState<VerificationDetail | null>(null);
  const [busy, setBusy] = useState(false);
  // The decision the sheet is open for, or null while it is closed.
  const [sheet, setSheet] = useState<VerificationDecisionValue | null>(null);
  const sending = useRef(false);
  const [note, setNote] = useState("");
  const [noteMessage, setNoteMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  useEffect(() => {
    setChanged(null);
  }, [request.data]);
  const r = changed ?? request.data;

  function open(decision: VerificationDecisionValue) {
    setNoteMessage(null);
    setError(null);
    setSheet(decision);
  }

  async function send() {
    if (sending.current || !r || !sheet) return;
    const problem = noteError(note);
    if (problem) {
      setNoteMessage(problem);
      return;
    }
    sending.current = true;
    setBusy(true);
    setError(null);
    setSuccess(null);
    setNoteMessage(null);
    const decision = sheet;
    try {
      const updated = await decideVerification(r.id, decision, note, r.version);
      setChanged(updated);
      setNote("");
      setSuccess(decision === "VERIFIED" ? "Company verified." : "Request rejected.");
      setSheet(null);
    } catch (e) {
      setSheet(null);
      if (e instanceof ApiError && e.status === 409) {
        setChanged(null);
        setError("This request changed since you opened it. Review it again before deciding.");
        request.reload();
      } else {
        setError(errorMessage(e));
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return { request, r, busy, sheet, setSheet, open, note, setNote, noteMessage, error, success, send };
}
