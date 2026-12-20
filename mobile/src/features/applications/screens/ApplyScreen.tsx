import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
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
    receivedId,
    review,
    confirm,
  } = useApply();

  if (receivedId) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <Screen
          topInset
          footer={
            <>
              <Button
                testID="apply.viewApplicationsButton"
                title="View My Applications"
                onPress={() => {
                  router.dismissAll();
                  router.navigate("/(student)/applications" as Href);
                }}
                className="mb-3"
              />
              <Button
                testID="apply.backToExploreButton"
                title="Back to Explore"
                variant="secondary"
                onPress={() => {
                  router.dismissAll();
                  router.navigate("/(student)/jobs" as Href);
                }}
              />
            </>
          }
        >
          <View className="mb-4 mt-8 h-16 w-16 items-center justify-center rounded-full bg-success-container">
            <Text className="text-title text-success">✓</Text>
          </View>
          <Text className="text-title text-ink">Application received</Text>
          <Text className="mb-4 mt-1 text-body text-muted">Your application is Pending. You can follow its status in My Applications.</Text>
          <Card>
            <Text className="text-card text-ink">What happens next?</Text>
            <Text className="mt-1 text-body text-muted">The recruiter reviews your application and updates its status.</Text>
          </Card>
        </Screen>
      </>
    );
  }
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
        <Text className="mb-4 text-base text-ink">You have already applied to this job.</Text>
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
    const actions = notOpen ? (
      <Button testID="apply.backButton" title="Back to job" variant="secondary" onPress={() => router.back()} />
    ) : (
      <>
        <Button testID="apply.confirmButton" title="Confirm submission" onPress={confirm} loading={submitting} disabled={!profile.complete} className="mb-3" />
        <Button testID="apply.editButton" title="Edit" variant="secondary" onPress={() => setStep("prepare")} disabled={submitting} />
      </>
    );
    return (
      <Screen footer={actions}>
        <Text className="mb-3 text-title text-ink">Review before submitting</Text>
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
          <Text className="mt-1 text-sm text-ink">This information is saved with your application.</Text>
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
          <Text className="text-sm text-ink">The application starts as Pending. You can apply only once to each job.</Text>
        </Card>
      </Screen>
    );
  }
  return (
    <Screen footer={<Button testID="apply.reviewButton" title="Review application" onPress={review} disabled={cvs.length === 0} />}>
      <Text className="text-title text-ink">Apply for Job</Text>
      <Text className="mb-4 mt-1 text-body text-muted">{[job.title ?? "Untitled job", job.companyName].filter(Boolean).join(" · ")}</Text>
      <ErrorBanner message={message} />

      <Text className="mb-2 text-base font-semibold text-ink">Choose a PDF CV</Text>
      {cvs.length === 0 ? (
        <Card>
          <Text className="mb-3 text-sm text-ink">Your CV library is empty. Upload a PDF CV first.</Text>
          <Button testID="apply.goToCvsButton" title="Go to My CVs" variant="secondary" onPress={() => router.push("/(student)/cvs" as Href)} />
        </Card>
      ) : (
        cvs.map((cv) => {
          const selected = cv.id === cvId;
          return (
            <Pressable key={cv.id} testID={`apply.cv.${cv.id}`} onPress={() => setCvId(cv.id)} accessibilityRole="radio" accessibilityState={{ selected }}>
              <View
                className={`mb-2 flex-row items-center rounded-xl border p-3 ${
                  selected ? "border-primary bg-primary-container" : "border-outline bg-surface"
                }`}
              >
                <View
                  className={`mr-3 h-5 w-5 rounded-full border-2 ${
                    selected ? "border-primary bg-primary" : "border-outline"
                  }`}
                />
                <View className="flex-1">
                  <Text className="text-base font-medium text-ink">{cv.displayName}</Text>
                  <Text className="text-xs text-muted">
                    {cv.originalFilename} · {formatSize(cv.sizeBytes)}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })
      )}
      {errors.cvVersionId ? <Text className="mb-2 text-sm text-error">{errors.cvVersionId}</Text> : null}
      {cvs.length > 0 ? (
        <Pressable testID="apply.manageCvsButton" onPress={() => router.push("/(student)/cvs" as Href)} className="mb-4 self-start">
          <Text className="font-semibold text-primary">Manage CV library</Text>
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

    </Screen>
  );
}
