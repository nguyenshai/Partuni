import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { apply } from "@/api/applications";
import { listCvs } from "@/api/cvs";
import { getJob } from "@/api/jobs";
import { getProfile } from "@/api/profile";
import type { CVResponse, JobDetail, StudentProfile } from "@/types/api";
import { formatDateTime, formatSize } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";
import { MAX_COVER_NOTE } from "@/shared/lib/validation";

type Loaded = { job: JobDetail; cvs: CVResponse[]; profile: StudentProfile };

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
        <ErrorBanner message={loaded.error ?? "Could not load the application form."} onRetry={loaded.reload} retryTestID="apply.retryButton" />
      </Screen>
    );
  }

  const { job, cvs, profile } = loaded.data;
  const selectedCv = cvs.find((c) => c.id === cvId) ?? null;

  // Already applied: open the existing application instead (UC08 A4, UC09 A2).
  if (job.myApplicationId) {
    return (
      <Screen>
        <Text className="mb-4 text-base text-slate-700">You have already applied to this job.</Text>
        <Button
          testID="apply.viewApplicationButton"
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
        <Button testID="apply.backButton" title="Back to job" variant="secondary" onPress={() => router.back()} />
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

  if (step === "review") {
    return (
      <Screen>
        <Text className="mb-3 text-xl font-bold text-slate-900">Review application</Text>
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
        <Card testID="apply.profileSummary">
          <InfoRow label="Name" value={profile.fullName} />
          <InfoRow label="Contact email" value={profile.contactEmail} />
          <InfoRow label="Phone" value={profile.phone || "(none)"} />
          <InfoRow label="Portfolio links" value={String(profile.portfolioLinks.length)} />
          <Text className="mt-1 text-sm text-slate-700">This information is saved with your application.</Text>
        </Card>
        {!profile.complete ? (
          <>
            <ErrorBanner message="Complete your name and contact email before applying." />
            <Button
              testID="apply.editProfileButton"
              title="Edit profile"
              variant="secondary"
              onPress={() => router.push("/(student)/profile" as Href)}
              className="mb-3"
            />
          </>
        ) : null}
        <Card>
          <Text className="text-sm text-slate-700">The application starts as Pending. You can apply only once to each job.</Text>
        </Card>
        {notOpen ? (
          <Button testID="apply.backButton" title="Back to job" variant="secondary" onPress={() => router.back()} className="mb-3" />
        ) : (
          <>
            <Button testID="apply.confirmButton" title="Confirm submission" onPress={confirm} loading={submitting} disabled={!profile.complete} className="mb-3" />
            <Button testID="apply.editButton" title="Edit" variant="secondary" onPress={() => setStep("prepare")} disabled={submitting} />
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
      {cvs.length === 0 ? (
        <Card>
          <Text className="mb-3 text-sm text-slate-700">Your CV library is empty. Upload a PDF CV first.</Text>
          <Button testID="apply.goToCvsButton" title="Go to My CVs" variant="secondary" onPress={() => router.push("/(student)/cvs" as Href)} />
        </Card>
      ) : (
        cvs.map((cv) => {
          const selected = cv.id === cvId;
          return (
            <Pressable key={cv.id} testID={`apply.cv.${cv.id}`} onPress={() => setCvId(cv.id)} accessibilityRole="radio" accessibilityState={{ selected }}>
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
        <Pressable testID="apply.manageCvsButton" onPress={() => router.push("/(student)/cvs" as Href)} className="mb-4 self-start">
          <Text className="font-semibold text-blue-700">Manage CV library</Text>
        </Pressable>
      ) : null}

      <TextField
        testID="apply.coverNote"
        label="Cover note (optional)"
        value={coverNote}
        onChangeText={setCoverNote}
        multiline
        maxLength={MAX_COVER_NOTE}
        hint={`${coverNote.length}/${MAX_COVER_NOTE} characters`}
        error={errors.coverNote}
      />

      <Button testID="apply.reviewButton" title="Review application" onPress={review} disabled={cvs.length === 0} />
    </Screen>
  );
}
