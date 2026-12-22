import { useEffect, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ApiError, errorMessage } from "@/shared/api/client";
import { getAdminJob, hideJob, restoreJob } from "@/features/admin/api";
import { hideError, restoreError } from "@/features/admin/moderation";
import type { AdminJobDetail, HideCategory } from "@/features/admin/types";
import { useLoad } from "@/shared/lib/useLoad";

/** UC18 One job: details, moderation history, hide and restore. A stale version (409) reloads the job. */
export function useJobModeration() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const job = useLoad(() => getAdminJob(String(id)));
  // The action response replaces what was loaded, so the screen shows the new state at once.
  const [changed, setChanged] = useState<AdminJobDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const sending = useRef(false);
  const [category, setCategory] = useState<HideCategory | null>(null);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  useEffect(() => {
    setChanged(null);
  }, [job.data]);
  const j = changed ?? job.data;

  function openSheet() {
    setFieldError(null);
    setError(null);
    setSheet(true);
  }

  async function send() {
    if (sending.current || !j) return;
    const hiding = j.visibility === "VISIBLE";
    const problem = hiding ? hideError(category) : restoreError(reason);
    if (problem) {
      setFieldError(problem);
      return;
    }
    sending.current = true;
    setBusy(true);
    setError(null);
    setSuccess(null);
    setFieldError(null);
    try {
      const updated = hiding ? await hideJob(j.id, category as HideCategory, note, j.version) : await restoreJob(j.id, reason, j.version);
      setChanged(updated);
      setCategory(null);
      setNote("");
      setReason("");
      setSuccess(hiding ? "Job hidden from students." : "Job restored.");
      setSheet(false);
    } catch (e) {
      setSheet(false);
      if (e instanceof ApiError && e.status === 409) {
        // Someone changed the job after it was opened: show the real state and ask again.
        setChanged(null);
        setError("This job changed since you opened it. Review it again before deciding.");
        job.reload();
      } else {
        setError(errorMessage(e));
      }
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return { job, j, busy, sheet, setSheet, openSheet, category, setCategory, note, setNote, reason, setReason, fieldError, error, success, send };
}
