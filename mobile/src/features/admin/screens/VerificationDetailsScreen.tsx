import { Text, View } from "react-native";
import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { VERIFICATION_LABELS } from "@/features/company/verification";
import { formatDate, formatDateTime } from "@/shared/lib/format";
import { MAX_REASON } from "@/shared/lib/validation";
import { useVerificationDetails } from "@/features/admin/hooks/useVerificationDetails";

export default function VerificationDetailsScreen() {
  const { request, r, busy, sheet, setSheet, open, note, setNote, noteMessage, error, success, send } = useVerificationDetails();

  if (request.loading && !r) return <Loading />;
  if (!r) {
    return (
      <Screen>
        <ErrorBanner message={request.error ?? "The request could not be loaded."} onRetry={request.reload} retryTestID="adminVerification.retryButton" />
      </Screen>
    );
  }
  const pending = r.status === "PENDING";
  const tone = r.status === "VERIFIED" ? "green" : pending ? "amber" : "red";
  const footer = pending ? (
    <View>
      <Button testID="adminVerification.verifyButton" title="Verify company" disabled={busy} onPress={() => open("VERIFIED")} className="mb-3" />
      <Button testID="adminVerification.rejectButton" title="Reject" variant="danger" disabled={busy} onPress={() => open("REJECTED")} />
    </View>
  ) : null;
  const c = r.company;
  return (
    <Screen footer={footer}>
      <SuccessBanner message={success} />
      <ErrorBanner message={error} />
      {request.error ? <ErrorBanner message={request.error} onRetry={request.reload} retryTestID="adminVerification.retryButton" /> : null}

      <Card>
        <Text className="text-xl font-bold text-ink">{r.companyName}</Text>
        <View className="mb-2 mt-1 flex-row flex-wrap">
          <StateBadge label={VERIFICATION_LABELS[r.status] ?? r.status} tone={tone} />
        </View>
        <InfoRow label="Registered name" value={r.businessName} />
        <InfoRow label="Registration no." value={r.businessReference} />
        <InfoRow label="Requested" value={formatDate(r.submittedAt)} />
        {r.reviewNote ? <InfoRow label="Review note" value={r.reviewNote} /> : null}
        {r.reviewerEmail ? <InfoRow label="Reviewed by" value={r.reviewerEmail} /> : null}
      </Card>

      <Card testID="adminVerification.profile">
        <Text className="mb-2 text-base font-semibold text-ink">Company profile</Text>
        <InfoRow label="Name" value={c.name ?? "—"} />
        <InfoRow label="City" value={c.city ?? "—"} />
        <InfoRow label="Contact email" value={c.contactEmail ?? "—"} />
        <InfoRow label="Website" value={c.website ?? "—"} />
        <InfoRow label="Phone" value={c.phone ?? "—"} />
        <InfoRow label="Industry" value={c.industry ?? "—"} />
        <Text className="mb-1 mt-2 text-sm font-medium text-ink">Description</Text>
        <Text className="text-sm text-ink">{c.description ?? "—"}</Text>
      </Card>

      <Card testID="adminVerification.history">
        <Text className="mb-2 text-base font-semibold text-ink">All requests of this company</Text>
        {r.history.map((h) => (
          <View key={h.id} className="mb-3">
            <Text className="text-sm font-semibold text-ink">{VERIFICATION_LABELS[h.status] ?? h.status}</Text>
            <Text className="text-sm text-ink">{h.businessName}</Text>
            {h.reviewNote ? <Text className="text-sm text-ink">{h.reviewNote}</Text> : null}
            <Text className="text-xs text-muted">{formatDateTime(h.reviewedAt ?? h.submittedAt)}</Text>
          </View>
        ))}
      </Card>

      <BottomSheet visible={sheet !== null} title={sheet === "VERIFIED" ? "Verify company" : "Reject request"} onClose={() => !busy && setSheet(null)}>
        <Text className="mb-3 text-body text-muted">
          {sheet === "VERIFIED" ? "A Verified badge shows on the company and its jobs." : "No badge is shown. The recruiter sees your note and can request again."}
        </Text>
        <TextField
          testID="adminVerification.note"
          label="Review note *"
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={MAX_REASON}
          error={noteMessage}
          editable={!busy}
        />
        <Button
          testID="adminVerification.confirmButton"
          title={sheet === "VERIFIED" ? "Verify" : "Reject"}
          variant={sheet === "VERIFIED" ? "primary" : "danger"}
          loading={busy}
          disabled={busy}
          onPress={send}
          className="mb-3"
        />
        <Button testID="adminVerification.cancelButton" title="Cancel" variant="secondary" disabled={busy} onPress={() => setSheet(null)} />
      </BottomSheet>
    </Screen>
  );
}
