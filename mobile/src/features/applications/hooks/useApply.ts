import { useState } from "react";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { apply } from "@/features/applications/api";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { MAX_COVER_NOTE } from "@/shared/lib/validation";
import { listCvs } from "@/features/cvs/api";
import { getJob } from "@/features/jobs/api";
import { getProfile } from "@/features/profile/api";
import type { CVResponse, JobDetail, StudentProfile } from "@/shared/types/api";
import { useLoad } from "@/shared/lib/useLoad";

type Loaded = { job: JobDetail; cvs: CVResponse[]; profile: StudentProfile };

/**
 * UC09 Apply for job: pick one CV, optional cover note (≤ 1000), review, confirm.
 * 201 (new) and 200 (already applied, e.g. a retry after a lost response) are both success.
 */
export function useApply() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = String(id);
  const loaded = useLoad<Loaded>(async () => {
    const [job, cvs, profile] = await Promise.all([getJob(jobId), listCvs(), getProfile()]);
    return { job, cvs, profile };
  });
  const [cvId, setCvId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [step, setStep] = useState<"prepare" | "review">("prepare");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [notOpen, setNotOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  /** Set after a new submission: shows "Application received" (Figma 04 / 12). */
  const [receivedId, setReceivedId] = useState<string | null>(null);

  const selectedCv = loaded.data?.cvs.find((c) => c.id === cvId) ?? null;

  function review() {
    const local: Record<string, string> = {};
    if (!selectedCv) local.cvVersionId = "Choose one PDF CV";
    if (coverNote.length > MAX_COVER_NOTE) local.coverNote = `At most ${MAX_COVER_NOTE} characters`;
    setErrors(local);
    setMessage(null);
    if (Object.keys(local).length === 0) setStep("review");
  }
  async function confirm() {
    if (!selectedCv) return;
    setSubmitting(true);
    setMessage(null);
    setErrors({});
    setNotOpen(false);
    try {
      const note = coverNote.trim();
      const { application, created } = await apply(jobId, {
        cvVersionId: selectedCv.id,
        ...(note ? { coverNote: note } : {}),
      });
      if (created) {
        setReceivedId(application.applicationId);
        return;
      }
      router.replace({
        pathname: "/(student)/applications/[id]",
        params: { id: application.applicationId, justSubmitted: "existing" },
      } as Href);
    } catch (e) {
      const fields = fieldErrors(e);
      setMessage(errorMessage(e));
      setErrors(fields);
      if (e instanceof ApiError && e.status === 409) setNotOpen(true);
      // Field problems are fixed on the first step.
      if (fields.cvVersionId || fields.coverNote) setStep("prepare");
      // B003: the CV is gone (removed on another device). The job 404 is checked first by the server
      // and the job was just shown, so any 404 here means the CV. Reload the list and drop the selection.
      if ((e instanceof ApiError && e.status === 404) || fields.cvVersionId) {
        setCvId(null);
        setStep("prepare");
        loaded.reload();
      }
      setSubmitting(false);
    }
  }

  return { loaded, cvId, selectedCv, setCvId, coverNote, setCoverNote, step, setStep, errors, message, notOpen, submitting, receivedId, review, confirm };
}
