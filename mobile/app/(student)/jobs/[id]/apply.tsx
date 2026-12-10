import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button } from "@/components/Button";
import { ErrorBanner } from "@/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/components/Screen";
import { TextField } from "@/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/api/client";
import {getProfile} from "@/api/sprint5";
import type {StudentProfile} from "@/types/api";
import { apply } from "@/api/applications";
import { listCvs } from "@/api/cvs";
import { getJob } from "@/api/jobs";
import type { CVResponse, JobDetail } from "@/types/api";
import { formatDateTime, formatSize } from "@/lib/format";
import { useLoad } from "@/lib/useLoad";
import { MAX_COVER_NOTE } from "@/lib/validation";

type Loaded = { profile: StudentProfile; job: JobDetail; cvs: CVResponse[] };

/**
 * UC09 Apply for job: pick one CV, optional cover note (≤ 1000), review, confirm.
 * 201 (new) and 200 (already applied, e.g. a retry after a lost response) are both success.
 */
export default function ApplyScreen() {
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

  if (loaded.loading && !loaded.data) return <Loading />;
  if (loaded.error || !loaded.data) {
    return (
      <Screen>
        <ErrorBanner message={loaded.error ?? "Could not load the application form."} onRetry={loaded.reload} />
      </Screen>
    );
  }

  const { job, cvs } = loaded.data;
  const selectedCv = cvs.find((c) => c.id === cvId) ?? null;

  // Already applied: open the existing application instead (UC08 A4, UC09 A2).
  if (job.myApplicationId) {
    return (
      <Screen>
        <Text className="mb-4 text-base text-slate-700">You have already applied to this job.</Text>
        <Button
          title="View my application"
          onPress={() =>
            router.replace({ pathname: "/(student)/applications/[id]", params: { id: job.myApplicationId! } } as Href)
          }
        />
      </Screen>
    );
  }

  if (!job.acceptingApplications) {
    return (
      <Screen>
        <ErrorBanner message="This job is no longer accepting applications." />
        <Button title="Back to job" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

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
      router.replace({
        pathname: "/(student)/applications/[id]",
        params: { id: application.applicationId, justSubmitted: created ? "new" : "existing" },
      } as Href);
    } catch (e) {
      const fields = fieldErrors(e);
      setMessage(errorMessage(e));
      setErrors(fields);
      if (e instanceof ApiError && e.status === 409) setNotOpen(true);
      // Field problems are fixed on the first step.
      if (fields.cvVersionId || (e instanceof ApiError && e.status===404)) { setCvId(null); setStep("prepare"); loaded.reload(); }
      if (fields.cvVersionId || fields.coverNote) setStep("prepare");
      setSubmitting(false);
    }
  }

  if (step === "review") {
    const profileIncomplete = loaded.data.profile.complete === false;
    return (
      <Screen>
        <Text className="mb-3 text-xl font-bold text-slate-900">Review application</Text>
        <InfoRow label="Applicant" value={loaded.data.profile.fullName}/><InfoRow label="Contact email" value={loaded.data.profile.contactEmail}/>
        {profileIncomplete ? (
          <View className="mb-3">
            <ErrorBanner message="Complete your name and contact email before applying." />
            <Button
              title="Edit profile"
              variant="secondary"
              onPress={() => router.push("/(student)/profile" as Href)}
            />
          </View>
        ) : null}
        <ErrorBanner message={message} />
        <Card>
          <InfoRow label="Job" value={job.title} />
          <InfoRow label="Company" value={job.companyName} />
          <InfoRow label="Deadline" value={formatDateTime(job.deadline)} />
        </Card>
        <Card>
          <InfoRow label="CV" value={selectedCv ? selectedCv.displayName : null} />
          <InfoRow label="Cover note" value={coverNote.trim() || "(none)"} />
        </Card>
        <Card>
          <Text className="text-sm text-slate-700">
            Your name and contact email are taken from your profile when you submit. The application starts as
            Pending. You can apply only once to each job.
          </Text>
        </Card>
        {notOpen ? (
          <Button title="Back to job" variant="secondary" onPress={() => router.back()} className="mb-3" />
        ) : (
          <>
            <Button title="Confirm submission" onPress={confirm} loading={submitting} disabled={profileIncomplete} className="mb-3" />
            <Button title="Edit" variant="secondary" onPress={() => setStep("prepare")} disabled={submitting} />
          </>
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <Text className="text-xl font-bold text-slate-900">{job.title ?? "Untitled job"}</Text>
      <Text className="mb-4 text-base text-blue-700">{job.companyName ?? ""}</Text>
      <ErrorBanner message={message} />

      <Text className="mb-2 text-base font-semibold text-slate-900">Choose a PDF CV</Text>
        <InfoRow label="Applicant" value={loaded.data.profile.fullName}/><InfoRow label="Contact email" value={loaded.data.profile.contactEmail}/>
      {cvs.length === 0 ? (
        <Card>
          <Text className="mb-3 text-sm text-slate-700">Your CV library is empty. Upload a PDF CV first.</Text>
          <Button title="Go to My CVs" variant="secondary" onPress={() => router.push("/(student)/cvs" as Href)} />
        </Card>
      ) : (
        cvs.map((cv) => {
          const selected = cv.id === cvId;
          return (
            <Pressable testID={"apply.cv."+cv.id} key={cv.id} onPress={() => setCvId(cv.id)} accessibilityRole="radio" accessibilityState={{ selected }}>
              <View
                className={`mb-2 flex-row items-center rounded-xl border p-3 ${
                  selected ? "border-blue-700 bg-blue-50" : "border-slate-200 bg-white"
                }`}
              >
                <View
                  className={`mr-3 h-5 w-5 rounded-full border-2 ${
                    selected ? "border-blue-700 bg-blue-700" : "border-slate-400"
                  }`}
                />
                <View className="flex-1">
                  <Text className="text-base font-medium text-slate-900">{cv.displayName}</Text>
                  <Text className="text-xs text-slate-500">
                    {cv.originalFilename} · {formatSize(cv.sizeBytes)}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })
      )}
      {errors.cvVersionId ? <Text className="mb-2 text-sm text-red-600">{errors.cvVersionId}</Text> : null}
      {cvs.length > 0 ? (
        <Pressable testID="apply.manageCvs" onPress={() => router.push("/(student)/cvs" as Href)} className="mb-4 self-start">
          <Text className="font-semibold text-blue-700">Manage CV library</Text>
        </Pressable>
      ) : null}

      <TextField
        label="Cover note (optional)"
        value={coverNote}
        onChangeText={setCoverNote}
        multiline
        maxLength={MAX_COVER_NOTE}
        hint={`${coverNote.length}/${MAX_COVER_NOTE} characters`}
        error={errors.coverNote}
      />

      <Button title="Review application" onPress={review} disabled={cvs.length === 0} />
    </Screen>
  );
}
