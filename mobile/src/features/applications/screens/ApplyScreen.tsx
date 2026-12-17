import { Pressable, Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { formatDateTime, formatSize } from "@/shared/lib/format";
import { MAX_COVER_NOTE } from "@/shared/lib/validation";
import { useApply } from "@/features/applications/hooks/useApply";

export default function ApplyScreen() {
  const {
    loaded,
    cvId,
    selectedCv,
    setCvId,
    coverNote,
    setCoverNote,
    step,
    setStep,
    errors,
    message,
    notOpen,
    submitting,
    review,
    confirm,
  } = useApply();

  if (loaded.loading && !loaded.data) return <Loading />;
  if (loaded.error || !loaded.data) {
    return (
      <Screen>
        <ErrorBanner message={loaded.error ?? "Could not load the application form."} onRetry={loaded.reload} retryTestID="apply.retryButton" />
      </Screen>
    );
  }
  const { job, cvs, profile } = loaded.data;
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
