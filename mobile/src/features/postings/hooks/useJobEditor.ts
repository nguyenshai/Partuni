import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { closeJob, createJob, deleteJob, getMyJob, publishJob, reopenJob, updateJob } from "@/features/postings/api";
import { type Job } from "@/features/postings/types";
import { inputToDeadline } from "@/shared/lib/format";
import { buildInput, EMPTY, publishProblems, toForm, type Form } from "@/features/postings/jobForm";
import { isValidDate } from "@/shared/lib/validation";

type Busy = null | "save" | "publish" | "close" | "reopen" | "delete";

/**
 * UC12 job editor. New → save draft / publish. DRAFT → save, publish, delete.
 * PUBLISHED → save changes (rechecked), close. CLOSED → save changes, reopen with a new deadline.
 */
export function useJobEditor() {
  const params = useLocalSearchParams<{ id?: string }>();
  const initialId = typeof params.id === "string" && params.id ? params.id : null;
  const [jobId, setJobId] = useState<string | null>(initialId);
  const [job, setJob] = useState<Job | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(initialId !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reopenDeadline, setReopenDeadline] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [loadCount, setLoadCount] = useState(0);
  useEffect(() => {
    if (!initialId) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    getMyJob(initialId)
      .then((j) => {
        if (!active) return;
        setJob(j);
        setForm(toForm(j));
      })
      .catch((e: unknown) => {
        if (active) setLoadError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialId, loadCount]);
  const set = (key: keyof Form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));
  function begin(action: Busy) {
    setBusy(action);
    setMessage(null);
    setSuccess(null);
    setErrors({});
  }
  function fail(e: unknown, fieldPrefix?: string) {
    // No response while creating a new job: the server may still have saved it (e.g. the request timed out).
    const maybeCreated = !jobId && e instanceof ApiError && e.status === 0;
    setMessage(
      maybeCreated
        ? `${errorMessage(e)} The draft may already have been saved. Check My postings before trying again, to avoid a duplicate.`
        : errorMessage(e),
    );
    const f = fieldErrors(e);
    if (fieldPrefix) {
      // Reopen errors (fields.deadline) belong to the reopen field.
      setErrors(f.deadline ? { reopenDeadline: f.deadline } : {});
    } else {
      setErrors(f);
    }
  }
  function applySaved(saved: Job, text: string) {
    setJob(saved);
    setJobId(saved.id);
    setForm(toForm(saved));
    setSuccess(text);
  }
  /** POST for a new job, PUT for an existing one. Returns the saved job or null on failure. */
  async function persist(): Promise<Job | null> {
    const { input, errors: local } = buildInput(form, job);
    if (!input) {
      setErrors(local);
      setMessage("Please fix the highlighted fields.");
      return null;
    }
    return jobId ? updateJob(jobId, input) : createJob(input);
  }
  async function save() {
    begin("save");
    try {
      const saved = await persist();
      if (saved) applySaved(saved, saved.state === "DRAFT" ? "Draft saved." : "Changes saved.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }
  async function publish() {
    begin("publish");
    // B004: check the publish rules first so an incomplete form sends no POST or PUT.
    const problems = publishProblems(form, new Date());
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      setMessage("Fill in the highlighted fields to publish. You can still save a draft.");
      setBusy(null);
      return;
    }
    try {
      const saved = await persist();
      if (!saved) return;
      // Keep the saved draft even if publishing fails, so later saves update it instead of creating another.
      setJob(saved);
      setJobId(saved.id);
      const published = await publishJob(saved.id);
      applySaved(published, "Job published. Students can now see it.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }
  function confirmClose() {
    Alert.alert("Close posting", "Students will no longer be able to apply. Existing applications are kept.", [
      { text: "Cancel", style: "cancel" },
      { text: "Close posting", style: "destructive", onPress: () => doClose() },
    ]);
  }
  async function doClose() {
    if (!jobId) return;
    begin("close");
    try {
      applySaved(await closeJob(jobId), "Job closed.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }
  async function reopen() {
    if (!jobId) return;
    const d = reopenDeadline.trim();
    if (!isValidDate(d)) {
      setErrors({ reopenDeadline: "Enter the new deadline as YYYY-MM-DD" });
      setMessage(null);
      setSuccess(null);
      return;
    }
    begin("reopen");
    try {
      applySaved(await reopenJob(jobId, inputToDeadline(d)), "Job reopened.");
      setReopenDeadline("");
    } catch (e) {
      fail(e, "reopen");
    } finally {
      setBusy(null);
    }
  }
  function confirmDelete() {
    Alert.alert("Delete draft", "This draft will be deleted permanently.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => doDelete() },
    ]);
  }
  async function doDelete() {
    if (!jobId) return;
    begin("delete");
    try {
      await deleteJob(jobId);
      setBusy(null);
      router.back();
    } catch (e) {
      fail(e);
      setBusy(null);
    }
  }

  return { job, form, setForm, loading, loadError, reopenDeadline, setReopenDeadline, errors, message, success, busy, setLoadCount, set, save, publish, confirmClose, reopen, confirmDelete };
}
