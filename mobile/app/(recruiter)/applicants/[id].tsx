import { useEffect, useRef, useState } from "react";
import { Alert, Linking, Pressable, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { History } from "@/shared/components/History";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import { applicantCvPath, decide, getApplicant } from "@/api/recruiterApplications";
import type { Decision, RecruiterApplicationDetail } from "@/types/api";
import { MAX_DECISION_MESSAGE, mailtoUrl, telUrl } from "@/lib/contact";
import { formatDateTime, formatSize, STATUS_LABELS } from "@/shared/lib/format";
import { openPdf } from "@/shared/lib/pdf";
import { useLoad } from "@/shared/lib/useLoad";

const NO_APP = "No app on this phone can open this link.";

type Busy = null | "cv" | "ACCEPTED" | "REJECTED";

/** UC14 review an application, UC15 accept or reject it, UC16 contact the candidate. */
export default function ApplicantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useLoad(() => getApplicant(String(id)));
  // The decision response replaces what was loaded, so the screen shows the new status at once.
  const [decided, setDecided] = useState<RecruiterApplicationDetail | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  // Set synchronously, so a fast double tap cannot send two requests before the state updates.
  const sending = useRef(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  // Fresh data (after a reload, or a change made elsewhere) replaces the local post-action copy.
  useEffect(() => {
    setDecided(null);
  }, [app.data]);

  const a = decided ?? app.data;

  async function openCv(appId: string, name: string) {
    if (sending.current) return;
    sending.current = true;
    setBusy("cv");
    setError(null);
    try {
      await openPdf(applicantCvPath(appId), name);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      sending.current = false;
      setBusy(null);
    }
  }

  function confirm(decision: Decision) {
    const accept = decision === "ACCEPTED";
    Alert.alert(
      accept ? "Accept application" : "Reject application",
      accept ? "Accept this application? This decision is final." : "Reject this application? This decision is final.",
      [
        { text: "Cancel", style: "cancel" },
        { text: accept ? "Accept" : "Reject", style: accept ? "default" : "destructive", onPress: () => send(decision) },
      ],
    );
  }

  async function send(decision: Decision) {
    if (sending.current) return;
    sending.current = true;
    setBusy(decision);
    setError(null);
    setSuccess(null);
    setMessageError(null);
    try {
      const trimmed = message.trim();
      const updated = await decide(String(id), trimmed ? { decision, message: trimmed } : { decision });
      setDecided(updated);
      setMessage("");
      setSuccess(decision === "ACCEPTED" ? "Application accepted." : "Application rejected.");
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 409) {
        // Already decided elsewhere (UC15 A2/A5): show the real status.
        setDecided(null);
        app.reload();
      } else if (e instanceof ApiError && e.status === 400) {
        setMessageError(fieldErrors(e).message ?? null);
      }
    } finally {
      sending.current = false;
      setBusy(null);
    }
  }

  async function openLink(url: string, webOnly = false) {
    setLinkError(null);
    if (webOnly && !/^https?:\/\//i.test(url)) {
      setLinkError(NO_APP);
      return;
    }
    try {
      await Linking.openURL(url);
    } catch {
      setLinkError(NO_APP);
    }
  }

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
