import { Redirect, Stack, type Href } from "expo-router";
import { Loading } from "@/shared/components/Screen";
import { useAuth } from "@/features/auth/context/AuthContext";
import { headerOptions, homeFor } from "@/shared/lib/routes";

/** Student screens. Signed-out users go to Sign In; a recruiter goes to their own home. */
export default function StudentLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (session.role !== "STUDENT") return <Redirect href={homeFor(session.role) as Href} />;
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="jobs/index" options={{ title: "Explore jobs" }} />
      <Stack.Screen name="jobs/[id]/index" options={{ title: "Job details" }} />
      <Stack.Screen name="jobs/[id]/apply" options={{ title: "Apply" }} />
      <Stack.Screen name="applications/index" options={{ title: "My applications" }} />
      <Stack.Screen name="applications/[id]" options={{ title: "Application" }} />
      <Stack.Screen name="profile" options={{ title: "My profile" }} />
      <Stack.Screen name="cvs" options={{ title: "My CVs" }} />
    </Stack>
  );
}
