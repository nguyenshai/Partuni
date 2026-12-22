import { Pressable, ScrollView, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { BottomSheet } from "@/shared/components/BottomSheet";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { SlotPicker } from "@/shared/components/SlotPicker";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { HeaderButton } from "@/shared/components/HeaderButton";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import type { JobSummary, PayPeriod } from "@/shared/types/api";
import { ARRANGEMENT_LABELS, EMPLOYMENT_LABELS, PAY_PERIODS, PAY_PERIOD_LABELS, formatDateTime, salaryUnit } from "@/shared/lib/format";
import { useJobsList } from "@/features/jobs/hooks/useJobsList";

function JobCard({ job }: { job: JobSummary }) {
  return (
    <Pressable testID={`jobs.item.${job.id}`} onPress={() => router.push({ pathname: "/(student)/jobs/[id]", params: { id: job.id } } as Href)}>
      <Card>
        <Text className="text-lg font-semibold text-ink">{job.title ?? "Untitled job"}</Text>
        <Text className="mb-1 text-base text-primary">{job.companyName ?? ""}</Text>
        {job.companyVerified ? <StateBadge label="Verified company" tone="green" /> : null}
        <Text className="text-sm text-muted">
          {[
            job.city,
            job.employmentType ? EMPLOYMENT_LABELS[job.employmentType] : null,
            job.workArrangement ? ARRANGEMENT_LABELS[job.workArrangement] : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
        {job.salary ? <Text className="text-sm font-medium text-ink">{job.salary}</Text> : null}
        <Text className="mt-1 text-xs text-muted">Deadline: {formatDateTime(job.deadline)}</Text>
      </Card>
    </Pressable>
  );
}

export default function JobsListScreen() {
  const { keyword, setKeyword, draft, setFilter, showFilters, openFilters, closeFilters, filterErrors, activeFilters, jobs, search, applyFilters, clearFilters } = useJobsList();

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View className="flex-row">
              <HeaderButton testID="jobs.cvsButton" title="My CVs" onPress={() => router.push("/(student)/cvs" as Href)} />
              <SignOutButton testID="jobs.signOutButton" />
            </View>
          ),
        }}
      />
      <Screen>
        <PageTitle title="Explore jobs" subtitle="Find opportunities that fit your studies." />
        <TextField
          testID="jobs.keyword"
          label="Keyword"
          value={keyword}
          onChangeText={setKeyword}
          placeholder="Title, company or description"
          returnKeyType="search"
          onSubmitEditing={() => search()}
        />

        <Button testID="jobs.filtersToggle" title="Filters" variant="secondary" onPress={openFilters} className="mb-3" />

        <BottomSheet visible={showFilters} title="Filter jobs" onClose={closeFilters}>
          <ScrollView className="max-h-96" keyboardShouldPersistTaps="handled">
            <TextField testID="jobs.city" label="City" value={draft.city} onChangeText={setFilter("city")} placeholder="e.g. Ho Chi Minh City" />
            <Choice<PayPeriod>
              testID="jobs.filterPayPeriod"
              label="Salary is paid"
              value={draft.payPeriod}
              onChange={setFilter("payPeriod")}
              options={PAY_PERIODS.map((v) => ({ value: v, label: PAY_PERIOD_LABELS[v] }))}
            />
            <View className="flex-row">
              <View className="mr-2 flex-1">
                <TextField
                  testID="jobs.salaryMin"
                  label={`Salary min (${salaryUnit(draft.payPeriod)})`}
                  value={draft.salaryMin}
                  onChangeText={setFilter("salaryMin")}
                  keyboardType="number-pad"
                  error={filterErrors.salaryMin}
                />
              </View>
              <View className="ml-2 flex-1">
                <TextField
                  testID="jobs.salaryMax"
                  label={`Salary max (${salaryUnit(draft.payPeriod)})`}
                  value={draft.salaryMax}
                  onChangeText={setFilter("salaryMax")}
                  keyboardType="number-pad"
                  error={filterErrors.salaryMax}
                />
              </View>
            </View>
            <TextField
              testID="jobs.skills"
              label="Skills"
              value={draft.skills}
              onChangeText={setFilter("skills")}
              autoCapitalize="none"
              placeholder="e.g. Excel, English"
              hint="Comma-separated. Jobs must have all of them."
            />
            <SlotPicker
              testID="jobs.filterSlots"
              label="Times you can work"
              value={draft.slots}
              onChange={setFilter("slots")}
              hint="Only jobs whose working times all fall inside your selection are shown. Jobs that do not list times are hidden."
            />
          </ScrollView>
          <Button testID="jobs.applyFiltersButton" title="Apply filters" onPress={applyFilters} className="mb-3" />
          <Button testID="jobs.clearFiltersButton" title="Clear all filters" variant="secondary" onPress={clearFilters} disabled={jobs.loading} />
        </BottomSheet>

        <Button testID="jobs.searchButton" title="Search" onPress={() => search()} loading={jobs.loading} className="mb-4" />

        {activeFilters.length ? (
          <View className="mb-3 flex-row flex-wrap">
            {activeFilters.map((f) => (
              <StateBadge key={f} label={f} tone="blue" />
            ))}
          </View>
        ) : null}

        <ErrorBanner message={jobs.error} onRetry={jobs.reload} retryTestID="jobs.retryButton" />
        {jobs.loading ? <Text className="mt-4 text-center text-muted">Loading jobs…</Text> : null}

        {!jobs.error && !jobs.loading && jobs.data ? (
          jobs.data.length === 0 ? (
            <Text className="mt-4 text-center text-muted">No open jobs match your search.</Text>
          ) : (
            jobs.data.map((job) => <JobCard key={job.id} job={job} />)
          )
        ) : null}
        {!jobs.error && !jobs.loading && jobs.hasMore ? (
          <>
            <ErrorBanner message={jobs.moreError} />
            <Button testID="jobs.loadMoreButton" title="Load more" variant="secondary" onPress={jobs.loadMore} loading={jobs.loadingMore} />
          </>
        ) : null}
      </Screen>
    </>
  );
}
