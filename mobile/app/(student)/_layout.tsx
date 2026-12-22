import { Redirect, Stack, type Href } from "expo-router";
import { Loading } from "@/shared/components/Screen";
import { useAuth } from "@/features/auth/context/AuthContext";
import { headerOptions, homeFor } from "@/shared/lib/routes";

/** Student screens. The three tabs live in (tabs); detail screens are pushed on top and hide the tab bar.
 *  Signed-out users go to Sign In; a recruiter goes to their own home. */
export default function StudentLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (session.role !== "STUDENT") return <Redirect href={homeFor(session.role) as Href} />;
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="jobs/[id]/index" options={{ title: "Job details" }} />
      <Stack.Screen name="jobs/[id]/apply" options={{ title: "Apply for Job" }} />
      <Stack.Screen name="applications/[id]" options={{ title: "Application Details" }} />
      <Stack.Screen name="cvs" options={{ title: "My CVs" }} />
      <Stack.Screen name="scan-cv" options={{ title: "Scan CV" }} />
    </Stack>
  );
}
