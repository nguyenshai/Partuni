import { Text, View } from "react-native";
import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, InfoRow, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { formatDate, formatDateTime, STATE_LABELS } from "@/shared/lib/format";
import { MAX_REASON } from "@/shared/lib/validation";
import { HIDE_CATEGORIES } from "@/features/admin/moderation";
import { useJobModeration } from "@/features/admin/hooks/useJobModeration";

export default function JobModerationScreen() {
  const { job, j, busy, sheet, setSheet, openSheet, category, setCategory, note, setNote, reason, setReason, fieldError, error, success, send } =
    useJobModeration();

  if (job.loading && !j) return <Loading />;
  if (!j) {
    return (
      <Screen>
        <ErrorBanner message={job.error ?? "The job could not be loaded."} onRetry={job.reload} retryTestID="adminJob.retryButton" />
      </Screen>
    );
  }
  const visible = j.visibility === "VISIBLE";
  const footer = visible ? (
    <Button testID="adminJob.hideButton" title="Hide job" variant="danger" disabled={busy} onPress={openSheet} />
  ) : (
    <Button testID="adminJob.restoreButton" title="Restore job" disabled={busy} onPress={openSheet} />
  );
  return (
    <Screen footer={footer}>
      <SuccessBanner message={success} />
      <ErrorBanner message={error} />
      {job.error ? <ErrorBanner message={job.error} onRetry={job.reload} retryTestID="adminJob.retryButton" /> : null}

      <Card>
        <Text className="text-xl font-bold text-ink">{j.title || "Untitled job"}</Text>
        <Text className="mb-3 text-base text-muted">{j.companyName}</Text>
        <View className="mb-2 flex-row flex-wrap">
          <StateBadge label={STATE_LABELS[j.state] ?? j.state} tone={stateTone(j.state)} />
          <StateBadge label={visible ? "Visible" : "Hidden"} tone={visible ? "green" : "red"} />
        </View>
        <InfoRow label="City" value={j.city ?? "—"} />
        <InfoRow label="Salary" value={j.salary ?? "—"} />
        <InfoRow label="Schedule" value={j.schedule ?? "—"} />
        <InfoRow label="Posted" value={formatDate(j.postedAt)} />
        <InfoRow label="Deadline" value={formatDate(j.deadline)} />
      </Card>

      <Card>
        <Text className="mb-1 text-base font-semibold text-ink">Description</Text>
        <Text className="mb-3 text-sm text-ink">{j.description || "—"}</Text>
        <Text className="mb-1 text-base font-semibold text-ink">Requirements</Text>
        <Text className="text-sm text-ink">{j.requirements || "—"}</Text>
      </Card>

      <Card testID="adminJob.history">
        <Text className="mb-2 text-base font-semibold text-ink">Moderation history</Text>
        {j.history.length === 0 ? <Text className="text-sm text-muted">No moderation yet.</Text> : null}
        {j.history.map((h, i) => (
          <View key={`${h.changedAt}-${i}`} className="mb-3">
            <Text className="text-sm font-semibold text-ink">{h.action === "HIDE" ? "Hidden" : "Restored"}</Text>
            <Text className="text-sm text-ink">{h.reason}</Text>
            <Text className="text-xs text-muted">by {h.adminEmail}</Text>
            <Text className="text-xs text-muted">{formatDateTime(h.changedAt)}</Text>
          </View>
        ))}
      </Card>

      <BottomSheet visible={sheet} title={visible ? "Hide job" : "Restore job"} onClose={() => !busy && setSheet(false)}>
        <Text className="mb-3 text-body text-muted">
          {visible ? "Students will no longer see this job. The recruiter sees the reason." : "Students can see this job again."}
        </Text>
        {visible ? (
          <>
            <Choice testID="adminJob.category" label="Reason" options={HIDE_CATEGORIES} value={category} onChange={setCategory} error={fieldError} disabled={busy} />
            <TextField testID="adminJob.note" label="Note (optional)" value={note} onChangeText={setNote} multiline maxLength={MAX_REASON} editable={!busy} />
          </>
        ) : (
          <TextField
            testID="adminJob.reason"
            label="Reason"
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={MAX_REASON}
            error={fieldError}
            editable={!busy}
          />
        )}
        <Button
          testID="adminJob.confirmButton"
          title={visible ? "Hide" : "Restore"}
          variant={visible ? "danger" : "primary"}
          loading={busy}
          disabled={busy}
          onPress={send}
          className="mb-3"
        />
        <Button testID="adminJob.cancelButton" title="Cancel" variant="secondary" disabled={busy} onPress={() => setSheet(false)} />
      </BottomSheet>
    </Screen>
  );
}
