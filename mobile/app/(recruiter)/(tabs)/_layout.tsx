import { Tabs } from "expo-router";
import { tabBarOptions } from "@/shared/lib/routes";

/** Bottom tab bar for the recruiter: Jobs, Company. */
export default function RecruiterTabs() {
  return (
    <Tabs screenOptions={{ ...tabBarOptions, headerTitle: "" }}>
      <Tabs.Screen name="jobs/index" options={{ title: "My job postings", tabBarLabel: "Jobs", tabBarButtonTestID: "tabs.jobs" }} />
      <Tabs.Screen name="company" options={{ headerShown: false, title: "Company profile", tabBarLabel: "Company", tabBarButtonTestID: "tabs.company" }} />
    </Tabs>
  );
}
