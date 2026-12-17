import { useEffect, useState } from "react";
import { Alert, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner, SuccessBanner } from "@/shared/components/ErrorBanner";
import { Card, Loading, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { ApiError, errorMessage, fieldErrors } from "@/shared/api/client";
import {
  closeJob,
  createJob,
  deleteJob,
  getMyJob,
  publishJob,
  reopenJob,
  updateJob,
} from "@/api/recruiterJobs";
import {
  EMPLOYMENT_TYPES,
  WORK_ARRANGEMENTS,
  type EmploymentType,
  type Job,
  type WorkArrangement,
} from "@/types/api";
import {
  ARRANGEMENT_LABELS,
  EMPLOYMENT_LABELS,
  formatDateTime,
  inputToDeadline,
  STATE_LABELS,
} from "@/shared/lib/format";
import { buildInput, EMPTY, publishProblems, toForm, type Form } from "@/lib/jobForm";
import { isValidDate } from "@/shared/lib/validation";

type Busy = null | "save" | "publish" | "close" | "reopen" | "delete";

/**
 * UC12 job editor. New → save draft / publish. DRAFT → save, publish, delete.
 * PUBLISHED → save changes (rechecked), close. CLOSED → save changes, reopen with a new deadline.
 */
export default function JobEditor() {
  const params = useLocalSearchParams<{ id?: string }>();
  const initialId = typeof params.id === "string" && params.id ? params.id : null;

  const [jobId, setJobId] = useState<string | null>(initialId);
  const [job, setJob] = useState<Job | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(initialId !== null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reopenDeadline, setReopenDeadline] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    if (!initialId) return;
    let active = true;
    setLoading(true);
    setLoadError(null);
    getMyJob(initialId)
      .then((j) => {
        if (!active) return;
        setJob(j);
        setForm(toForm(j));
      })
      .catch((e: unknown) => {
        if (active) setLoadError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialId, loadCount]);

  const set = (key: keyof Form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  function begin(action: Busy) {
    setBusy(action);
    setMessage(null);
    setSuccess(null);
    setErrors({});
  }

  function fail(e: unknown, fieldPrefix?: string) {
    // No response while creating a new job: the server may still have saved it (e.g. the request timed out).
    const maybeCreated = !jobId && e instanceof ApiError && e.status === 0;
    setMessage(
      maybeCreated
        ? `${errorMessage(e)} The draft may already have been saved. Check My postings before trying again, to avoid a duplicate.`
        : errorMessage(e),
    );
    const f = fieldErrors(e);
    if (fieldPrefix) {
      // Reopen errors (fields.deadline) belong to the reopen field.
      setErrors(f.deadline ? { reopenDeadline: f.deadline } : {});
    } else {
      setErrors(f);
    }
  }

  function applySaved(saved: Job, text: string) {
    setJob(saved);
    setJobId(saved.id);
    setForm(toForm(saved));
    setSuccess(text);
  }

  /** POST for a new job, PUT for an existing one. Returns the saved job or null on failure. */
  async function persist(): Promise<Job | null> {
    const { input, errors: local } = buildInput(form, job);
    if (!input) {
      setErrors(local);
      setMessage("Please fix the highlighted fields.");
      return null;
    }
    return jobId ? updateJob(jobId, input) : createJob(input);
  }

  async function save() {
    begin("save");
    try {
      const saved = await persist();
      if (saved) applySaved(saved, saved.state === "DRAFT" ? "Draft saved." : "Changes saved.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function publish() {
    begin("publish");
    // B004: check the publish rules first so an incomplete form sends no POST or PUT.
    const problems = publishProblems(form, new Date());
    if (Object.keys(problems).length > 0) {
      setErrors(problems);
      setMessage("Fill in the highlighted fields to publish. You can still save a draft.");
      setBusy(null);
      return;
    }
    try {
      const saved = await persist();
      if (!saved) return;
      // Keep the saved draft even if publishing fails, so later saves update it instead of creating another.
      setJob(saved);
      setJobId(saved.id);
      const published = await publishJob(saved.id);
      applySaved(published, "Job published. Students can now see it.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  function confirmClose() {
    Alert.alert("Close posting", "Students will no longer be able to apply. Existing applications are kept.", [
      { text: "Cancel", style: "cancel" },
      { text: "Close posting", style: "destructive", onPress: () => doClose() },
    ]);
  }

  async function doClose() {
    if (!jobId) return;
    begin("close");
    try {
      applySaved(await closeJob(jobId), "Job closed.");
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function reopen() {
    if (!jobId) return;
    const d = reopenDeadline.trim();
    if (!isValidDate(d)) {
      setErrors({ reopenDeadline: "Enter the new deadline as YYYY-MM-DD" });
      setMessage(null);
      setSuccess(null);
      return;
    }
    begin("reopen");
    try {
      applySaved(await reopenJob(jobId, inputToDeadline(d)), "Job reopened.");
      setReopenDeadline("");
    } catch (e) {
      fail(e, "reopen");
    } finally {
      setBusy(null);
    }
  }

  function confirmDelete() {
    Alert.alert("Delete draft", "This draft will be deleted permanently.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => doDelete() },
    ]);
  }

  async function doDelete() {
    if (!jobId) return;
    begin("delete");
    try {
      await deleteJob(jobId);
      setBusy(null);
      router.back();
    } catch (e) {
      fail(e);
      setBusy(null);
    }
  }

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

        <TextField testID="jobEditor.title" label="Title *" value={form.title} onChangeText={set("title")} error={errors.title} maxLength={200} editable={!disabled} />
        <TextField
          testID="jobEditor.description"
          label="Description *"
          value={form.description}
          onChangeText={set("description")}
          multiline
          error={errors.description}
          editable={!disabled}
        />
        <TextField
          testID="jobEditor.requirements"
          label="Requirements"
          value={form.requirements}
          onChangeText={set("requirements")}
          multiline
          error={errors.requirements}
          editable={!disabled}
        />
        <TextField
          testID="jobEditor.skills"
          label="Required skills *"
          value={form.skills}
          onChangeText={set("skills")}
          hint="Comma-separated, e.g. Excel, English, Communication"
          error={errors.skills}
          editable={!disabled}
        />
        <TextField testID="jobEditor.city" label="City or province *" value={form.city} onChangeText={set("city")} error={errors.city} maxLength={100} editable={!disabled} />
        <Choice<EmploymentType>
          testID="jobEditor.employmentType"
          label="Employment type *"
          value={form.employmentType}
          onChange={(v) => setForm((f) => ({ ...f, employmentType: v }))}
          options={EMPLOYMENT_TYPES.map((v) => ({ value: v, label: EMPLOYMENT_LABELS[v] }))}
          error={errors.employmentType}
          disabled={disabled}
        />
        <Choice<WorkArrangement>
          testID="jobEditor.workArrangement"
          label="Work arrangement *"
          value={form.workArrangement}
          onChange={(v) => setForm((f) => ({ ...f, workArrangement: v }))}
          options={WORK_ARRANGEMENTS.map((v) => ({ value: v, label: ARRANGEMENT_LABELS[v] }))}
          error={errors.workArrangement}
          disabled={disabled}
        />
        <TextField
          testID="jobEditor.schedule"
          label="Schedule *"
          value={form.schedule}
          onChangeText={set("schedule")}
          placeholder="e.g. Weekends, 8:00–12:00"
          error={errors.schedule}
          maxLength={500}
          editable={!disabled}
        />
        <TextField
          testID="jobEditor.deadline"
          label="Deadline *"
          value={form.deadline}
          onChangeText={set("deadline")}
          placeholder="YYYY-MM-DD"
          hint="Applications close at 23:59 Vietnam time (UTC+7) on this day."
          error={errors.deadline}
          editable={!disabled}
        />
        <View className="flex-row">
          <View className="mr-2 flex-1">
            <TextField
              testID="jobEditor.salaryMin"
              label="Salary min (VND/month)"
              value={form.salaryMin}
              onChangeText={set("salaryMin")}
              keyboardType="number-pad"
              error={errors.salaryMin}
              editable={!disabled}
            />
          </View>
          <View className="ml-2 flex-1">
            <TextField
              testID="jobEditor.salaryMax"
              label="Salary max (VND/month)"
              value={form.salaryMax}
              onChangeText={set("salaryMax")}
              keyboardType="number-pad"
              error={errors.salaryMax}
              editable={!disabled}
            />
          </View>
        </View>
        <Text className="mb-4 text-xs text-slate-500">* Required to publish. A draft can be saved incomplete.</Text>

        {state === null || state === "DRAFT" ? (
          <>
            <Button testID="jobEditor.saveDraftButton" title="Save draft" variant="secondary" onPress={save} loading={busy === "save"} disabled={disabled} className="mb-3" />
            <Button testID="jobEditor.publishButton" title="Publish" onPress={publish} loading={busy === "publish"} disabled={disabled} className="mb-3" />
            {state === "DRAFT" ? (
              <Button testID="jobEditor.deleteButton" title="Delete draft" variant="danger" onPress={confirmDelete} loading={busy === "delete"} disabled={disabled} />
            ) : null}
          </>
        ) : null}

        {state === "PUBLISHED" ? (
          <>
            <Button testID="jobEditor.saveButton" title="Save changes" onPress={save} loading={busy === "save"} disabled={disabled} className="mb-3" />
            <Button testID="jobEditor.closeButton" title="Close posting" variant="danger" onPress={confirmClose} loading={busy === "close"} disabled={disabled} />
          </>
        ) : null}

        {state === "CLOSED" ? (
          <>
            <Button testID="jobEditor.saveButton" title="Save changes" onPress={save} loading={busy === "save"} disabled={disabled} className="mb-4" />
            <Card>
              <Text className="mb-2 text-base font-semibold text-slate-900">Reopen posting</Text>
              <TextField
                testID="jobEditor.reopenDeadline"
                label="New deadline"
                value={reopenDeadline}
                onChangeText={setReopenDeadline}
                placeholder="YYYY-MM-DD"
                hint="Must be in the future. Closes at 23:59 Vietnam time."
                error={errors.reopenDeadline}
                editable={!disabled}
              />
              <Button testID="jobEditor.reopenButton" title="Reopen" onPress={reopen} loading={busy === "reopen"} disabled={disabled} />
            </Card>
          </>
        ) : null}
      </Screen>
    </>
  );
}
