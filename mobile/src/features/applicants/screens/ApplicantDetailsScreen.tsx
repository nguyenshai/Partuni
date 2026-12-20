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

function DecisionOption({
  label,
  text,
  color,
  selected,
  onPress,
  testID,
}: {
  label: string;
  text: string;
  color: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable testID={testID} accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress}>
      <Card className={selected ? "border-primary !bg-primary-container" : ""}>
        <Text className={`text-card ${color}`}>{label}</Text>
        <Text className="text-body text-muted">{text}</Text>
      </Card>
    </Pressable>
  );
}

export default function ApplicantDetailsScreen() {
  const { app, busy, message, setMessage, messageError, error, success, linkError, a, openCv, step, setStep, choice, setChoice, send, openLink } = useApplicantDetails();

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

  if (a.status === "PENDING" && step === "choose") {
    return (
      <Screen
        footer={
          <>
            <Button testID="applicant.continueButton" title="Continue to review" onPress={() => setStep("confirm")} disabled={!choice} className="mb-3" />
            <Button testID="applicant.cancelButton" title="Cancel" variant="secondary" onPress={() => setStep("details")} />
          </>
        }
      >
        <Text className="text-title text-ink">Choose next status</Text>
        <Text className="mb-4 mt-1 text-body text-muted">{p.fullName} · Current: Pending</Text>
        <ErrorBanner message={error} />
        <DecisionOption
          testID="applicant.acceptButton"
          label="Accepted"
          text="Accept this application."
          color="text-success"
          selected={choice === "ACCEPTED"}
          onPress={() => setChoice("ACCEPTED")}
        />
        <DecisionOption
          testID="applicant.rejectButton"
          label="Rejected"
          text="Close this application with a rejection."
          color="text-error"
          selected={choice === "REJECTED"}
          onPress={() => setChoice("REJECTED")}
        />
        <TextField
          testID="applicant.message"
          label="Message to the candidate (optional)"
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={MAX_DECISION_MESSAGE}
          hint={`${message.length}/${MAX_DECISION_MESSAGE}`}
          error={messageError}
        />
      </Screen>
    );
  }
  if (a.status === "PENDING" && step === "confirm" && choice) {
    const accept = choice === "ACCEPTED";
    return (
      <Screen
        footer={
          <>
            <Button
              testID="applicant.confirmButton"
              title={accept ? "Confirm acceptance" : "Confirm rejection"}
              variant={accept ? "primary" : "danger"}
              onPress={() => send(choice)}
              loading={busy === choice}
              disabled={disabled}
              className="mb-3"
            />
            <Button testID="applicant.backButton" title="Back" variant="secondary" onPress={() => setStep("choose")} disabled={disabled} />
          </>
        }
      >
        <Text className="mb-4 text-title text-ink">{accept ? "Confirm status change" : "Confirm rejection"}</Text>
        <Card>
          <Text className="text-card text-ink">{p.fullName}</Text>
          <Text className={`text-card ${accept ? "text-success" : "text-error"}`}>Pending → {STATUS_LABELS[choice]}</Text>
          <Text className="mt-1 text-body text-muted">{message.trim() ? `Message: ${message.trim()}` : "No message to the candidate."}</Text>
        </Card>
        <Text className="text-body text-muted">This decision is final. It is saved with its time and shown in the student's status history.</Text>
      </Screen>
    );
  }
  return (
    <Screen
      footer={
        a.status === "PENDING" ? (
          <Button
            testID="applicant.updateStatusButton"
            title="Update status"
            onPress={() => {
              setChoice(null);
              setStep("choose");
            }}
            disabled={disabled}
          />
        ) : null
      }
    >
      <Text className="mb-3 text-title text-ink">Candidate application</Text>
      <SuccessBanner message={success} />
      <ErrorBanner message={error} />
      {app.error ? <ErrorBanner message={app.error} onRetry={app.reload} retryTestID="applicant.retryButton" /> : null}

      <Card>
        <Text className="text-xl font-bold text-ink">{p.fullName}</Text>
        <Text className="mb-3 text-base text-primary">{a.jobTitle ?? "Job"}</Text>
        <View className="mb-2 flex-row">
          <StateBadge label={STATUS_LABELS[a.status] ?? a.status} tone={stateTone(a.status)} />
        </View>
        <InfoRow label="Submitted" value={formatDateTime(a.submittedAt)} />
        <InfoRow label="Cover note" value={a.coverNote || "(none)"} />
      </Card>

      <Card>
        <Text className="text-base font-semibold text-ink">Submitted information</Text>
        <Text className="mb-3 text-xs text-muted">As sent with the application</Text>
        <InfoRow label="Full name" value={p.fullName} />
        <InfoRow label="Contact email" value={p.contactEmail} selectable />
        <InfoRow label="Phone" value={p.phone} selectable />
        <InfoRow label="Education" value={p.education} />
        <InfoRow label="Skills" value={p.skills} />
        <InfoRow label="Experience" value={p.experience} />
        <InfoRow label="Availability" value={p.availability} />
        {a.portfolioLinks.map((l, i) => (
          <Pressable key={`${l.url}-${i}`} accessibilityRole="link" onPress={() => openLink(l.url, true)} className="mb-2">
            <Text className="text-xs uppercase text-muted">{l.label || "Link"}</Text>
            <Text className="text-base text-primary underline">{l.url}</Text>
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
        <Text className="mb-2 text-base font-semibold text-ink">Contact</Text>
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
          <Text testID="applicant.noContact" className="text-sm text-muted">
            This candidate has no contact details.
          </Text>
        )}
      </Card>

      <History testID="applicant.history" entries={a.history} />

    </Screen>
  );
}
