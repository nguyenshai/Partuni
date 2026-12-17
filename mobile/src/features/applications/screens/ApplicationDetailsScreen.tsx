import { Text, View } from "react-native";
import { router, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { History } from "@/shared/components/History";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { AVAILABILITY_LABELS, formatDateTime, STATUS_LABELS } from "@/shared/lib/format";
import { useApplicationDetails } from "@/features/applications/hooks/useApplicationDetails";

export default function ApplicationDetailsScreen() {
  const { justSubmitted, app, opening, cvError, openCv } = useApplicationDetails();

  if (app.loading && !app.data) return <Loading />;
  if (app.error || !app.data) {
    return (
      <Screen>
        <ErrorBanner message={app.error ?? "The application could not be loaded."} onRetry={app.reload} retryTestID="application.retryButton" />
      </Screen>
    );
  }
  const a = app.data;
  return (
    <Screen>
      {justSubmitted === "new" ? <SuccessBanner message="Your application has been submitted." /> : null}
      {justSubmitted === "existing" ? (
        <SuccessBanner message="You had already applied to this job. This is your existing application." />
      ) : null}

      <Card>
        <Text className="text-xl font-bold text-slate-900">{a.jobTitle ?? "Job"}</Text>
        <Text className="mb-3 text-base text-blue-700">{a.companyName ?? ""}</Text>
        <View className="mb-2 flex-row">
          <StateBadge label={STATUS_LABELS[a.status] ?? a.status} tone={stateTone(a.status)} />
          <StateBadge label={AVAILABILITY_LABELS[a.jobAvailability] ?? a.jobAvailability} tone={stateTone(a.jobAvailability)} />
        </View>
        <InfoRow label="Submitted" value={formatDateTime(a.submittedAt)} />
        <InfoRow label="Cover note" value={a.coverNote || "(none)"} />
      </Card>

      {a.jobAvailability !== "OPEN" ? (
        <Text className="mb-4 text-sm text-slate-600">New applications to this job are closed; your application is kept.</Text>
      ) : null}

      <Card>
        <Text className="text-base font-semibold text-slate-900">Submitted information</Text>
        <Text className="mb-3 text-xs text-slate-500">As sent with your application</Text>
        <InfoRow label="Full name" value={a.submittedProfile.fullName} />
        <InfoRow label="Contact email" value={a.submittedProfile.contactEmail} />
        <InfoRow label="Phone" value={a.submittedProfile.phone} />
        <InfoRow label="Education" value={a.submittedProfile.education} />
        <InfoRow label="Skills" value={a.submittedProfile.skills} />
        <InfoRow label="Experience" value={a.submittedProfile.experience} />
        <InfoRow label="Availability" value={a.submittedProfile.availability} />
        {a.portfolioLinks.map((l, i) => (
          <InfoRow key={`${l.url}-${i}`} label={l.label || "Link"} value={l.url} />
        ))}
      </Card>

      <Card>
        <InfoRow label="CV" value={a.cvDisplayName} />
        <ErrorBanner message={cvError} />
        <Button
          testID="application.openCvButton"
          title="Open CV"
          variant="secondary"
          loading={opening}
          disabled={opening}
          onPress={() => openCv(a.applicationId, a.cvDisplayName)}
        />
      </Card>

      <History entries={a.history} />

      {a.status === "PENDING" ? (
        <Text className="mb-4 text-sm text-slate-600">
          The recruiter will review your application. Its status stays Pending until they decide.
        </Text>
      ) : null}

      <Button
        testID="application.viewJobButton"
        title="View job"
        variant="secondary"
        className="mb-3"
        // navigate (not push) reuses the job screen if it is already on the stack.
        onPress={() => router.navigate({ pathname: "/(student)/jobs/[id]", params: { id: a.jobId } } as Href)}
      />
      <Button testID="application.backToJobsButton" title="Back to jobs" onPress={() => router.dismissTo("/(student)/jobs" as Href)} />
    </Screen>
  );
}
