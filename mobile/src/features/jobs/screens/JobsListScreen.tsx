import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { HeaderButton } from "@/shared/components/HeaderButton";
import { Card, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import type { JobSummary } from "@/shared/types/api";
import { ARRANGEMENT_LABELS, EMPLOYMENT_LABELS, formatDateTime } from "@/shared/lib/format";
import { useJobsList } from "@/features/jobs/hooks/useJobsList";

function JobCard({ job }: { job: JobSummary }) {
  return (
    <Pressable testID={`jobs.item.${job.id}`} onPress={() => router.push({ pathname: "/(student)/jobs/[id]", params: { id: job.id } } as Href)}>
      <Card>
        <Text className="text-lg font-semibold text-slate-900">{job.title ?? "Untitled job"}</Text>
        <Text className="mb-1 text-base text-blue-700">{job.companyName ?? ""}</Text>
        <Text className="text-sm text-slate-600">
          {[
            job.city,
            job.employmentType ? EMPLOYMENT_LABELS[job.employmentType] : null,
            job.workArrangement ? ARRANGEMENT_LABELS[job.workArrangement] : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        {job.salary ? <Text className="text-sm font-medium text-slate-800">{job.salary}</Text> : null}
        <Text className="mt-1 text-xs text-slate-500">Deadline: {formatDateTime(job.deadline)}</Text>
      </Card>
    </Pressable>
  );
}

export default function JobsListScreen() {
  const { keyword, setKeyword, city, setCity, salaryMin, setSalaryMin, salaryMax, setSalaryMax, skills, setSkills, showFilters, setShowFilters, filterErrors, activeFilters, jobs, search } = useJobsList();

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View className="flex-row">
              <HeaderButton testID="jobs.applicationsButton" title="Applications" onPress={() => router.push("/(student)/applications" as Href)} />
              <HeaderButton testID="jobs.profileButton" title="Profile" onPress={() => router.push("/(student)/profile" as Href)} />
              <HeaderButton testID="jobs.cvsButton" title="My CVs" onPress={() => router.push("/(student)/cvs" as Href)} />
              <SignOutButton testID="jobs.signOutButton" />
            </View>
          ),
        }}
      />
      <Screen>
        <TextField
          testID="jobs.keyword"
          label="Keyword"
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Title, company or description"
          returnKeyType="search"
          onSubmitEditing={() => search()}
        />

        <Pressable testID="jobs.filtersToggle" onPress={() => setShowFilters((v) => !v)} className="mb-3 self-start">
          <Text className="font-semibold text-blue-700">{showFilters ? "Hide filters ▲" : "Show filters ▼"}</Text>
        </Pressable>

        {showFilters ? (
          <Card>
            <TextField testID="jobs.city" label="City" value={city} onChangeText={setCity} placeholder="e.g. Ho Chi Minh City" />
            <View className="flex-row">
              <View className="mr-2 flex-1">
                <TextField
                  testID="jobs.salaryMin"
                  label="Salary min (VND/month)"
                  value={salaryMin}
                  onChangeText={setSalaryMin}
                  keyboardType="number-pad"
                  error={filterErrors.salaryMin}
                />
              </View>
              <View className="ml-2 flex-1">
                <TextField
                  testID="jobs.salaryMax"
                  label="Salary max (VND/month)"
                  value={salaryMax}
                  onChangeText={setSalaryMax}
                  keyboardType="number-pad"
                  error={filterErrors.salaryMax}
                />
              </View>
            </View>
            <TextField
              testID="jobs.skills"
              label="Skills"
              value={skills}
              onChangeText={setSkills}
              autoCapitalize="none"
              placeholder="e.g. Excel, English"
              hint="Comma-separated. Jobs must have all of them."
            />
            <Button testID="jobs.clearFiltersButton" title="Clear filters" variant="secondary" onPress={() => search(true)} disabled={jobs.loading} />
          </Card>
        ) : null}

        <Button testID="jobs.searchButton" title="Search" onPress={() => search()} loading={jobs.loading} className="mb-4" />

        {activeFilters.length ? (
          <View className="mb-3 flex-row flex-wrap">
            {activeFilters.map((f) => (
              <StateBadge key={f} label={f} tone="blue" />
            ))}
          </View>
        ) : null}

        <ErrorBanner message={jobs.error} onRetry={jobs.reload} retryTestID="jobs.retryButton" />
        {jobs.loading ? <Text className="mt-4 text-center text-slate-500">Loading jobs…</Text> : null}

        {!jobs.error && !jobs.loading && jobs.data ? (
          jobs.data.length === 0 ? (
            <Text className="mt-4 text-center text-slate-500">No open jobs match your search.</Text>
          ) : (
            jobs.data.map((job) => <JobCard key={job.id} job={job} />)
          )
        ) : null}
      </Screen>
    </>
  );
}
