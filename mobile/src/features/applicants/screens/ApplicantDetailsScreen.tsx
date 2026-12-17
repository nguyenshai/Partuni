import { Pressable, Text, View } from "react-native";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { History } from "@/shared/components/History";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { MAX_DECISION_MESSAGE, mailtoUrl, telUrl } from "@/features/applicants/contact";
import { formatDateTime, formatSize, STATUS_LABELS } from "@/shared/lib/format";
import { useApplicantDetails } from "@/features/applicants/hooks/useApplicantDetails";

export default function ApplicantDetailsScreen() {
  const { app, busy, message, setMessage, messageError, error, success, linkError, a, openCv, confirm, openLink } = useApplicantDetails();

  if (app.loading && !a) return <Loading />;
  if (!a) {
    return (
      <Screen>
        <ErrorBanner message={app.error ?? "The application could not be loaded."} onRetry={app.reload} retryTestID="applicant.retryButton" />
      </Screen>
    );
  }
  const p = a.submittedProfile;
  const disabled = busy !== null;
  return (
    <Screen>
      <SuccessBanner message={success} />
      <ErrorBanner message={error} />
      {app.error ? <ErrorBanner message={app.error} onRetry={app.reload} retryTestID="applicant.retryButton" /> : null}

      <Card>
        <Text className="text-xl font-bold text-slate-900">{p.fullName}</Text>
        <Text className="mb-3 text-base text-blue-700">{a.jobTitle ?? "Job"}</Text>
        <View className="mb-2 flex-row">
          <StateBadge label={STATUS_LABELS[a.status] ?? a.status} tone={stateTone(a.status)} />
        </View>
        <InfoRow label="Submitted" value={formatDateTime(a.submittedAt)} />
        <InfoRow label="Cover note" value={a.coverNote || "(none)"} />
      </Card>

      <Card>
        <Text className="text-base font-semibold text-slate-900">Submitted information</Text>
        <Text className="mb-3 text-xs text-slate-500">As sent with the application</Text>
        <InfoRow label="Full name" value={p.fullName} />
        <InfoRow label="Contact email" value={p.contactEmail} selectable />
        <InfoRow label="Phone" value={p.phone} selectable />
        <InfoRow label="Education" value={p.education} />
        <InfoRow label="Skills" value={p.skills} />
        <InfoRow label="Experience" value={p.experience} />
        <InfoRow label="Availability" value={p.availability} />
        {a.portfolioLinks.map((l, i) => (
          <Pressable key={`${l.url}-${i}`} accessibilityRole="link" onPress={() => openLink(l.url, true)} className="mb-2">
            <Text className="text-xs uppercase text-slate-500">{l.label || "Link"}</Text>
            <Text className="text-base text-blue-700 underline">{l.url}</Text>
          </Pressable>
        ))}
      </Card>

      <Card>
        <InfoRow label="CV" value={`${a.cv.displayName} (${formatSize(a.cv.sizeBytes)})`} />
        <Button
          testID="applicant.openCvButton"
          title="Open CV"
          variant="secondary"
          loading={busy === "cv"}
          disabled={disabled}
          onPress={() => openCv(a.applicationId, a.cv.displayName)}
        />
      </Card>

      <Card>
        <Text className="mb-2 text-base font-semibold text-slate-900">Contact</Text>
        <ErrorBanner message={linkError} />
        {p.contactEmail || p.phone ? (
          <View className="flex-row">
            {p.contactEmail ? (
              <Button
                testID="applicant.emailButton"
                title="Email"
                variant="secondary"
                className="mr-3 flex-1"
                onPress={() => openLink(mailtoUrl(p.contactEmail, a.jobTitle))}
              />
            ) : null}
            {p.phone ? (
              <Button testID="applicant.callButton" title="Call" variant="secondary" className="flex-1" onPress={() => openLink(telUrl(p.phone as string))} />
            ) : null}
          </View>
        ) : (
          <Text testID="applicant.noContact" className="text-sm text-slate-600">
            This candidate has no contact details.
          </Text>
        )}
      </Card>

      <History testID="applicant.history" entries={a.history} />

      {a.status === "PENDING" ? (
        <Card>
          <Text className="mb-2 text-base font-semibold text-slate-900">Decision</Text>
          <TextField
            testID="applicant.message"
            label="Message to the candidate (optional)"
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={MAX_DECISION_MESSAGE}
            hint={`${message.length}/${MAX_DECISION_MESSAGE}`}
            error={messageError}
            editable={!disabled}
          />
          <Button
            testID="applicant.acceptButton"
            title="Accept"
            loading={busy === "ACCEPTED"}
            disabled={disabled}
            onPress={() => confirm("ACCEPTED")}
            className="mb-3"
          />
          <Button
            testID="applicant.rejectButton"
            title="Reject"
            variant="danger"
            loading={busy === "REJECTED"}
            disabled={disabled}
            onPress={() => confirm("REJECTED")}
          />
        </Card>
      ) : null}
    </Screen>
  );
}
