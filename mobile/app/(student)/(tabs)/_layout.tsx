import { Tabs } from "expo-router";
import { tabBarOptions } from "@/shared/lib/routes";

/** Bottom tab bar for the student: Explore, Applications, Profile (Figma 04 — Student). */
export default function StudentTabs() {
  return (
    <Tabs screenOptions={{ ...tabBarOptions, headerTitle: "" }}>
      <Tabs.Screen name="jobs/index" options={{ title: "Explore jobs", tabBarLabel: "Explore", tabBarButtonTestID: "tabs.explore" }} />
      <Tabs.Screen name="applications/index" options={{ headerShown: false, title: "My applications", tabBarLabel: "Applications", tabBarButtonTestID: "tabs.applications" }} />
      <Tabs.Screen name="profile" options={{ headerShown: false, title: "My profile", tabBarLabel: "Profile", tabBarButtonTestID: "tabs.profile" }} />
    </Tabs>
  );
}
