import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/features/auth/context/AuthContext";
import { ServerWakingBanner } from "@/shared/components/ServerWakingBanner";

/** RootNavigator: AuthProvider around the four route groups. Each group guards its own role. */
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(student)" />
          <Stack.Screen name="(recruiter)" />
          <Stack.Screen name="(admin)" />
        </Stack>
        <ServerWakingBanner />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
