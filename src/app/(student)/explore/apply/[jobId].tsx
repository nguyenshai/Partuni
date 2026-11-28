import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { submitApplication } from "../../../../api/ApplicationService";
import { listCvs } from "../../../../api/CvService";
import { ApiError } from "../../../../api/errors";
import { getJob } from "../../../../api/JobService";
import { Button } from "../../../../components/Button";
import { EmptyView, ErrorView, LoadingView } from "../../../../components/StateViews";
import { AVAILABILITY_TEXT, canApply, getAvailability } from "../../../../features/jobs/jobRules";
import { useAsyncData } from "../../../../lib/useAsyncData";
import type { ApplicationDetail } from "../../../../types/application";
import type { CvSummary } from "../../../../types/cv";

// UC09 Apply for job, in three steps on ONE screen:
//   form   -> choose a saved PDF CV and write an optional cover note
//   review -> check everything, then confirm (the application is created only here)
//   done   -> confirmation, the application starts as Pending
type Step = "form" | "review" | "done";

const TITLES: Record<Step, string> = {
  form: "Apply for Job",
  review: "Review Application",
  done: "Application Submitted",
};

function formatSize(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export default function ApplyScreen() {
  const router = useRouter();
  const { jobId } = useLocalSearchParams<{ jobId: string }>();

  const [step, setStep] = useState<Step>("form");
  const [selectedCvId, setSelectedCvId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<ApplicationDetail | null>(null);

  const loadJob = useCallback(() => getJob(jobId), [jobId]);
  const { data: job, status: jobStatus, error: jobError, reload: reloadJob } = useAsyncData(loadJob);

  const loadCvs = useCallback(() => listCvs(), []);
  const { data: cvs, status: cvStatus, error: cvError, reload: reloadCvs } = useAsyncData(loadCvs);

  // The first CV is selected until the student picks another one.
  const effectiveCvId = selectedCvId ?? cvs?.[0]?.id ?? null;
  const selectedCv: CvSummary | null = cvs?.find((cv) => cv.id === effectiveCvId) ?? null;

  async function confirmSubmission() {
    if (!selectedCv || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      // A retry after a network failure is safe: the backend returns the same application, never a second one.
      const created = await submitApplication(jobId, { cvVersionId: selectedCv.id, coverNote });
      setResult(created);
      setStep("done");
    } catch (e) {
      setSubmitError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function goToMyApplications() {
    router.dismissAll();
    router.navigate("/applications");
  }

  const header = <Stack.Screen options={{ title: TITLES[step], headerBackVisible: step !== "done" }} />;

  if ((jobStatus === "loading" && job === null) || (cvStatus === "loading" && cvs === null)) {
    return (
      <>
        {header}
        <LoadingView />
      </>
    );
  }
  if (jobStatus === "error") {
    return (
      <>
        {header}
        <ErrorView message={jobError ?? "Something went wrong."} onRetry={reloadJob} />
      </>
    );
  }
  if (cvStatus === "error") {
    return (
      <>
        {header}
        <ErrorView message={cvError ?? "Something went wrong."} onRetry={reloadCvs} />
      </>
    );
  }
  if (job === null || cvs === null) return null;

  // UC09 precondition: the job must still be open.
  if (step !== "done" && !canApply(job)) {
    return (
      <>
        {header}
        <EmptyView
          title="This job is not accepting applications"
          message={`${AVAILABILITY_TEXT[getAvailability(job)].detail}.`}
          actionLabel="Back to the job"
          onAction={() => router.back()}
        />
      </>
    );
  }

  // ---------- step 3: done ----------
  if (step === "done") {
    return (
      <View className="flex-1 bg-surface px-6 pt-10">
        {header}
        <View className="mb-6 h-16 w-16 items-center justify-center rounded-full bg-green-50">
          <Text className="text-3xl text-success">✓</Text>
        </View>
        <Text className="text-2xl font-bold text-ink">Application submitted</Text>
        <Text className="mt-2 text-base text-muted">
          Your application is Pending. Track the decision in My Applications.
        </Text>
        <View className="mt-5 rounded-2xl bg-green-50 p-4">
          <Text className="text-sm font-semibold text-success">What happens next?</Text>
          <Text className="mt-1 text-sm text-ink">
            The recruiter will review your application. You can submit only one application for this job.
          </Text>
        </View>
        {result ? <Text className="mt-3 text-xs text-muted">Reference: {result.applicationId}</Text> : null}
        <View className="mt-8 gap-3">
          <Button title="View My Applications" onPress={goToMyApplications} />
          <Button title="Back to Explore" variant="secondary" onPress={() => router.dismissAll()} />
        </View>
      </View>
    );
  }

  // ---------- step 2: review ----------
  if (step === "review") {
    return (
      <View className="flex-1 bg-surface">
        {header}
        <ScrollView contentContainerClassName="px-6 pt-2 pb-6">
          <Text className="text-2xl font-bold text-ink">Review before submitting</Text>
          <View className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">
            <Text className="text-base font-bold text-ink">{job.title}</Text>
            <Text className="mb-3 text-sm text-muted">{job.companyName}</Text>
            <Text className="mb-1 text-sm text-ink">
              <Text className="text-muted">CV: </Text>
              {selectedCv ? `${selectedCv.originalFilename} (PDF)` : "No CV selected"}
            </Text>
            <Text className="text-sm text-ink">
              <Text className="text-muted">Cover note: </Text>
              {coverNote.trim() ? coverNote.trim() : "No note"}
            </Text>
          </View>
          <Text className="mt-4 text-sm text-muted">
            Submitting creates one application with status Pending. You cannot submit a second application for the
            same job.
          </Text>
          {submitError ? <Text className="mt-4 text-sm text-danger">{submitError}</Text> : null}
        </ScrollView>
        <View className="gap-3 px-6 pb-6 pt-2">
          <Button title="Confirm submission" onPress={confirmSubmission} loading={submitting} disabled={!selectedCv} />
          <Button title="Back" variant="secondary" onPress={() => setStep("form")} disabled={submitting} />
        </View>
      </View>
    );
  }

  // ---------- step 1: form ----------
  return (
    <View className="flex-1 bg-surface">
      {header}
      <ScrollView contentContainerClassName="px-6 pt-2 pb-6" keyboardShouldPersistTaps="handled">
        <Text className="text-2xl font-bold text-ink">Apply for Job</Text>
        <Text className="mb-5 mt-1 text-sm text-muted">
          {job.title} · {job.companyName}
        </Text>

        <Text className="mb-2 text-sm font-medium text-ink">Select a PDF CV</Text>
        {cvs.length === 0 ? (
          <Text className="mb-4 rounded-2xl border border-gray-200 bg-white p-4 text-sm text-muted">
            You have no saved PDF CV. Add one in Profile, then come back to apply.
          </Text>
        ) : (
          <View className="mb-4 gap-2">
            {cvs.map((cv) => {
              const selected = cv.id === effectiveCvId;
              return (
                <Pressable
                  key={cv.id}
                  onPress={() => setSelectedCvId(cv.id)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  className={`rounded-2xl border p-4 ${selected ? "border-primary bg-primary-soft" : "border-gray-200 bg-white"}`}
                >
                  <Text className="text-base font-semibold text-ink">{cv.displayName}</Text>
                  <Text className="text-sm text-muted">
                    {cv.originalFilename} · PDF · {formatSize(cv.sizeBytes)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <Text className="mb-1 text-sm font-medium text-ink">Cover note (optional)</Text>
        <TextInput
          className="min-h-[96px] rounded-xl border border-gray-200 bg-white p-3 text-base text-ink"
          placeholder="Introduce yourself to the recruiter…"
          placeholderTextColor="#9CA3AF"
          multiline
          textAlignVertical="top"
          value={coverNote}
          onChangeText={setCoverNote}
          accessibilityLabel="Cover note"
        />
        <Text className="mt-3 text-xs text-muted">
          Your profile, portfolio, cover note and selected CV will be saved as a submission snapshot.
        </Text>
      </ScrollView>
      <View className="px-6 pb-6 pt-2">
        <Button title="Review application" onPress={() => setStep("review")} disabled={!selectedCv} />
      </View>
    </View>
  );
}