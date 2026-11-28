import { Stack } from "expo-router";
import { JobFilterProvider } from "../../../features/jobs/JobFilterContext";

/**
 * The Explore tab is its own small stack:
 *   index        -> job list with search (UC06)
 *   filters      -> Job Filters (UC07)
 *   [id]         -> Job Details (UC08)
 *   apply/[jobId] -> Apply for Job: form, review, confirmation (UC09)
 */
export default function ExploreLayout() {
  return (
    <JobFilterProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#F8F9FE" },
          headerShadowVisible: false,
          headerTintColor: "#1B2133",
          contentStyle: { backgroundColor: "#F8F9FE" },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="filters" options={{ title: "Job Filters" }} />
        <Stack.Screen name="[id]" options={{ title: "Job Details" }} />
        <Stack.Screen name="apply/[jobId]" options={{ title: "Apply for Job" }} />
      </Stack>
    </JobFilterProvider>
  );
}