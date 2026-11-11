import "../../global.css";

import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { AuthProvider, useAuth } from "../auth/AuthContext";

SplashScreen.preventAutoHideAsync();

/**
 * Role-based entry (SAD 4.1, RootNavigator):
 * signed out -> (auth); STUDENT -> (student); RECRUITER -> (recruiter).
 * Admin screens (P2) will be added as an (admin) group.
 */
function RootNavigator() {
  const { status, session } = useAuth();

  useEffect(() => {
    if (status !== "loading") SplashScreen.hideAsync();
  }, [status]);

  if (status === "loading") return null;

  const role = session?.role;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={status === "signedOut"}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={role === "STUDENT"}>
        <Stack.Screen name="(student)" />
      </Stack.Protected>
      <Stack.Protected guard={role === "RECRUITER"}>
        <Stack.Screen name="(recruiter)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}
