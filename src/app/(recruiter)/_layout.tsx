import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function RecruiterLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: "#2358A6" }}>
      <Tabs.Screen
        name="jobs"
        options={{ title: "Jobs", tabBarIcon: ({ color, size }) => <Ionicons name="briefcase-outline" color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="applicants"
        options={{ title: "Applicants", tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" color={color} size={size} /> }}
      />
    </Tabs>
  );
}
