import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Button } from "../../../components/Button";
import { OptionPicker } from "../../../components/OptionPicker";
import { useJobFilters } from "../../../features/jobs/JobFilterContext";
import { EMPTY_JOB_FILTERS } from "../../../features/jobs/jobFilters";
import { CITY_OPTIONS, EMPLOYMENT_TYPE_OPTIONS, WORK_ARRANGEMENT_OPTIONS } from "../../../features/jobs/jobOptions";
import type { JobFilters } from "../../../types/job";

// UC07 Filter jobs.
// The user edits a DRAFT copy. Nothing changes in the list until "Apply filters".
export default function JobFiltersScreen() {
  const router = useRouter();
  const { filters, setFilters } = useJobFilters();
  const [draft, setDraft] = useState<JobFilters>(filters);

  function applyFilters() {
    setFilters(draft);
    router.back();
  }

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerClassName="px-6 pt-2 pb-6">
        <Text className="text-2xl font-bold text-ink">Filter jobs</Text>
        <Text className="mb-6 mt-1 text-sm text-muted">Criteria are combined with the keyword.</Text>

        <OptionPicker
          label="City / province"
          options={CITY_OPTIONS}
          value={draft.city}
          onChange={(city) => setDraft({ ...draft, city })}
        />
        <OptionPicker
          label="Employment type"
          options={EMPLOYMENT_TYPE_OPTIONS}
          value={draft.employmentType}
          onChange={(employmentType) => setDraft({ ...draft, employmentType })}
        />
        <OptionPicker
          label="Work arrangement"
          options={WORK_ARRANGEMENT_OPTIONS}
          value={draft.workArrangement}
          onChange={(workArrangement) => setDraft({ ...draft, workArrangement })}
        />

        <Button title="Clear all filters" variant="secondary" onPress={() => setDraft(EMPTY_JOB_FILTERS)} />
      </ScrollView>

      <View className="px-6 pb-6 pt-2">
        <Button title="Apply filters" onPress={applyFilters} />
      </View>
    </View>
  );
}