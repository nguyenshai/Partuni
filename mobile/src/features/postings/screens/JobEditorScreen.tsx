import { Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { formatDateTime, STATE_LABELS } from "@/shared/lib/format";
import { JobActions } from "@/features/postings/components/JobActions";
import { JobForm } from "@/features/postings/components/JobForm";
import { useJobEditor } from "@/features/postings/hooks/useJobEditor";

export default function JobEditorScreen() {
  const { job, form, setForm, loading, loadError, reopenDeadline, setReopenDeadline, errors, message, success, busy, setLoadCount, set, save, publish, confirmClose, reopen, confirmDelete } = useJobEditor();

  if (loading) return <Loading />;
  if (loadError) {
    return (
      <Screen>
        <ErrorBanner message={loadError} onRetry={() => setLoadCount((n) => n + 1)} retryTestID="jobEditor.retryButton" />
      </Screen>
    );
  }
  const state = job?.state ?? null;
  const disabled = busy !== null;
  const title = !job ? "New posting" : state === "DRAFT" ? "Edit draft" : "Edit posting";
  const expired = !!job?.deadline && Date.parse(job.deadline) <= Date.now();
  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen>
        {job ? (
          <Card>
            <View className="flex-row flex-wrap">
              <StateBadge label={STATE_LABELS[job.state]} tone={stateTone(job.state)} />
              {expired ? <StateBadge label="Expired" tone="amber" /> : null}
              {job.visibility === "HIDDEN" ? <StateBadge label="Hidden" tone="gray" /> : null}
            </View>
            <Text className="mt-1 text-sm text-slate-600">Deadline: {formatDateTime(job.deadline)}</Text>
            <Text className="text-sm text-slate-600">
              {job.acceptingApplications ? "Students can apply now." : "Students cannot apply right now."}
            </Text>
          </Card>
        ) : null}

        {job && state !== "DRAFT" ? (
          <Button
            testID="jobEditor.applicantsButton"
            title="View applicants"
            variant="secondary"
            className="mb-4"
            disabled={disabled}
            onPress={() =>
              router.push({ pathname: "/(recruiter)/applicants", params: { jobId: job.id, jobTitle: job.title ?? "" } } as Href)
            }
          />
        ) : null}

        <SuccessBanner message={success} />
        <ErrorBanner message={message} />
        {errors.company ? (
          <View className="mb-4">
            <Text className="mb-2 text-sm text-red-600">{errors.company}</Text>
            <Button testID="jobEditor.companyButton" title="Open company profile" variant="secondary" onPress={() => router.push("/(recruiter)/company" as Href)} />
          </View>
        ) : null}

        <JobForm form={form} set={set} setForm={setForm} errors={errors} disabled={disabled} />
        <JobActions
          state={state}
          busy={busy}
          errors={errors}
          reopenDeadline={reopenDeadline}
          setReopenDeadline={setReopenDeadline}
          save={save}
          publish={publish}
          confirmClose={confirmClose}
          reopen={reopen}
          confirmDelete={confirmDelete}
        />
      </Screen>
    </>
  );
}
