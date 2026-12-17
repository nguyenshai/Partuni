import { Redirect, Stack, type Href } from "expo-router";
import { Loading } from "@/shared/components/Screen";
import { useAuth } from "@/features/auth/context/AuthContext";
import { headerOptions, homeFor } from "@/shared/lib/routes";

/** Recruiter screens. Signed-out users go to Sign In; a student goes to their own home. */
export default function RecruiterLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (session.role !== "RECRUITER") return <Redirect href={homeFor(session.role) as Href} />;
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="jobs/index" options={{ title: "My job postings" }} />
      <Stack.Screen name="jobs/editor" options={{ title: "Job posting" }} />
      <Stack.Screen name="applicants/index" options={{ title: "Applicants" }} />
      <Stack.Screen name="applicants/[id]" options={{ title: "Applicant" }} />
      <Stack.Screen name="company" options={{ title: "Company profile" }} />
    </Stack>
  );
}
