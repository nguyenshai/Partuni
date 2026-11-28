import { Pressable, Text, View } from "react-native";
import { Chip } from "../../components/Chip";
import { formatDate } from "../../lib/dates";
import type { JobSummary } from "../../types/job";
import { EMPLOYMENT_TYPE_OPTIONS, labelOf, WORK_ARRANGEMENT_OPTIONS } from "./jobOptions";

interface Props {
  job: JobSummary;
  onPress: (job: JobSummary) => void;
}

const MAX_SKILLS_SHOWN = 4;

/** One row of the Explore list (UC06). */
export function JobCard({ job, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.title} at ${job.companyName}`}
      onPress={() => onPress(job)}
      className="mb-3 rounded-2xl border border-gray-200 bg-white p-4 active:opacity-80"
    >
      <Text className="text-base font-bold text-ink" numberOfLines={2}>
        {job.title}
      </Text>
      <Text className="mt-1 text-sm text-muted">
        {job.companyName} · {job.city}
      </Text>
      <Text className="mt-1 text-sm text-muted">
        {labelOf(EMPLOYMENT_TYPE_OPTIONS, job.employmentType)} · {labelOf(WORK_ARRANGEMENT_OPTIONS, job.workArrangement)}
      </Text>
      <Text className={`mt-2 text-sm font-medium ${job.salary ? "text-primary" : "text-muted"}`}>
        {job.salary ?? "Salary not disclosed"}
      </Text>
      <Text className="mt-1 text-xs text-muted">Deadline: {formatDate(job.deadline)}</Text>
      {job.skills.length > 0 ? (
        <View className="mt-3 flex-row flex-wrap gap-2">
          {job.skills.slice(0, MAX_SKILLS_SHOWN).map((skill) => (
            <Chip key={skill} label={skill} />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}