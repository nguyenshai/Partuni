import { useLocalSearchParams, useRouter } from "expo-router";
import { type ReactNode, useCallback } from "react";
import { ScrollView, Text, View } from "react-native";
import { getJob } from "../../../api/JobService";
import { Button } from "../../../components/Button";
import { Chip } from "../../../components/Chip";
import { ErrorView, LoadingView } from "../../../components/StateViews";
import { EMPLOYMENT_TYPE_OPTIONS, labelOf, WORK_ARRANGEMENT_OPTIONS } from "../../../features/jobs/jobOptions";
import { AVAILABILITY_TEXT, canApply, getAvailability, type JobAvailability } from "../../../features/jobs/jobRules";
import { formatDateTime } from "../../../lib/dates";
import { useAsyncData } from "../../../lib/useAsyncData";

// UC08 View job details.
// Apply is enabled only for open jobs (closed, hidden and expired jobs can be read but not applied to).

const BANNER_STYLE: Record<JobAvailability, { box: string; text: string }> = {
  OPEN: { box: "bg-green-50", text: "text-success" },
  CLOSED: { box: "bg-gray-100", text: "text-muted" },
  EXPIRED: { box: "bg-amber-50", text: "text-amber-700" },
  HIDDEN: { box: "bg-gray-100", text: "text-muted" },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mt-6">
      <Text className="mb-2 text-base font-bold text-ink">{title}</Text>
      {children}
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <Text className="mb-1 text-sm text-ink">
      <Text className="text-muted">{label}: </Text>
      {value}
    </Text>
  );
}

export default function JobDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const load = useCallback(() => getJob(id), [id]);
  const { data: job, status, error, reload } = useAsyncData(load);

  if (status === "loading" && job === null) return <LoadingView />;
  if (status === "error") return <ErrorView message={error ?? "Something went wrong."} onRetry={reload} />;
  if (job === null) return null;

  const availability = getAvailability(job);
  const banner = BANNER_STYLE[availability];
  const text = AVAILABILITY_TEXT[availability];
  const jobId = job.id;

  function onApply() {
    router.push({ pathname: "/explore/apply/[jobId]", params: { jobId } });
  }

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="px-6 pb-6 pt-2">
        <Text className="text-sm font-semibold text-ink">{job.companyName}</Text>
        <Text className="text-sm text-muted">
          {job.companyIndustry} · {job.city}
        </Text>
        <Text className="mt-3 text-2xl font-bold text-ink">{job.title}</Text>

        <View className="mt-3 flex-row flex-wrap gap-2">
          <Chip label={labelOf(EMPLOYMENT_TYPE_OPTIONS, job.employmentType)} selected />
          <Chip label={labelOf(WORK_ARRANGEMENT_OPTIONS, job.workArrangement)} />
        </View>

        <Section title="Job overview">
          <View className="rounded-2xl border border-gray-200 bg-white p-4">
            <InfoRow label="Salary" value={job.salary ?? "Not disclosed"} />
            <InfoRow label="Location" value={job.city} />
            <InfoRow label="Workplace" value={labelOf(WORK_ARRANGEMENT_OPTIONS, job.workArrangement)} />
            <InfoRow label="Schedule" value={job.schedule} />
          </View>
        </Section>

        <View className={`mt-4 rounded-2xl p-4 ${banner.box}`}>
          <Text className={`text-sm font-semibold ${banner.text}`}>
            {text.title} · {text.detail}
          </Text>
          <Text className="mt-1 text-sm text-muted">Apply by {formatDateTime(job.deadline)}</Text>
        </View>

        <Section title="About this role">
          <Text className="text-sm leading-6 text-ink">{job.description}</Text>
        </Section>

        <Section title="Requirements">
          <Text className="text-sm leading-6 text-ink">{job.requirements}</Text>
        </Section>

        {job.skills.length > 0 ? (
          <Section title="Skills">
            <View className="flex-row flex-wrap gap-2">
              {job.skills.map((skill) => (
                <Chip key={skill} label={skill} />
              ))}
            </View>
          </Section>
        ) : null}
      </ScrollView>

      <View className="px-6 pb-6 pt-2">
        <Button title="Apply for this job" onPress={onApply} disabled={!canApply(job)} />
        {!canApply(job) ? <Text className="mt-2 text-center text-xs text-muted">{text.detail}.</Text> : null}
      </View>
    </View>
  );
}