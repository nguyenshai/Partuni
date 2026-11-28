import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { searchJobs } from "../../../api/JobService";
import { Chip } from "../../../components/Chip";
import { EmptyView, ErrorView, LoadingView } from "../../../components/StateViews";
import { JobCard } from "../../../features/jobs/JobCard";
import { useJobFilters } from "../../../features/jobs/JobFilterContext";
import { EMPLOYMENT_TYPE_OPTIONS, labelOf } from "../../../features/jobs/jobOptions";
import { useAsyncData } from "../../../lib/useAsyncData";
import { useDebouncedValue } from "../../../lib/useDebouncedValue";
import type { EmploymentType, JobSummary } from "../../../types/job";

// UC06 Search jobs (keyword) combined with UC07 Filter jobs.
// Quick chips: Part-time and Internship are shortcuts for the employment-type filter.
const QUICK_TYPES: EmploymentType[] = ["PART_TIME", "INTERNSHIP"];

export default function ExploreScreen() {
  const router = useRouter();
  const { filters, setFilters, clearFilters, activeCount } = useJobFilters();

  const [keyword, setKeyword] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // Wait until the user stops typing before calling the API.
  const debouncedKeyword = useDebouncedValue(keyword, 300);

  // A new `load` function (keyword or filters changed) makes the hook search again.
  const load = useCallback(() => searchJobs({ keyword: debouncedKeyword, ...filters }), [debouncedKeyword, filters]);
  const { data: jobs, status, error, reload } = useAsyncData(load);

  function toggleQuickType(type: EmploymentType) {
    setFilters({ ...filters, employmentType: filters.employmentType === type ? null : type });
  }

  async function onRefresh() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  function openJob(job: JobSummary) {
    router.push({ pathname: "/explore/[id]", params: { id: job.id } });
  }

  function resetSearch() {
    setKeyword("");
    clearFilters();
  }

  function renderResults() {
    if (status === "loading" && jobs === null) return <LoadingView message="Finding jobs…" />;
    if (status === "error") return <ErrorView message={error ?? "Something went wrong."} onRetry={reload} />;
    if (jobs === null || jobs.length === 0) {
      return (
        <EmptyView
          title="No jobs match your search"
          message="Try a different keyword or clear the filters."
          actionLabel="Clear search and filters"
          onAction={resetSearch}
        />
      );
    }
    return (
      <FlatList
        data={jobs}
        keyExtractor={(job) => job.id}
        renderItem={({ item }) => <JobCard job={item} onPress={openJob} />}
        contentContainerClassName="px-6 pb-6"
        keyboardShouldPersistTaps="handled"
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListHeaderComponent={
          <Text className="mb-3 text-xs text-muted">
            {status === "loading" ? "Updating…" : `${jobs.length} ${jobs.length === 1 ? "job" : "jobs"} found`}
          </Text>
        }
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* The search box is outside the list on purpose: it keeps keyboard focus while results reload. */}
      <View className="px-6 pt-4">
        <Text className="text-3xl font-bold text-ink">Explore jobs</Text>
        <Text className="mb-4 mt-1 text-base text-muted">Find opportunities that fit student life.</Text>

        <View className="mb-3 flex-row items-center rounded-full bg-white px-4">
          <Ionicons name="search" size={18} color="#6B7280" />
          <TextInput
            className="ml-2 h-12 flex-1 text-base text-ink"
            placeholder="Search title, company, description"
            placeholderTextColor="#9CA3AF"
            value={keyword}
            onChangeText={setKeyword}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search jobs"
          />
        </View>

        <View className="mb-4 flex-row flex-wrap gap-2">
          <Chip
            label={activeCount > 0 ? `Filters (${activeCount})` : "Filters"}
            selected={activeCount > 0}
            onPress={() => router.push("/explore/filters")}
          />
          {QUICK_TYPES.map((type) => (
            <Chip
              key={type}
              label={labelOf(EMPLOYMENT_TYPE_OPTIONS, type)}
              selected={filters.employmentType === type}
              onPress={() => toggleQuickType(type)}
            />
          ))}
        </View>
      </View>

      <View className="flex-1">{renderResults()}</View>
    </SafeAreaView>
  );
}