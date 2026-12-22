import { Redirect, Stack, type Href } from "expo-router";
import { Loading } from "@/shared/components/Screen";
import { useAuth } from "@/features/auth/context/AuthContext";
import { headerOptions, homeFor } from "@/shared/lib/routes";

/** Administrator screens. Signed-out users go to Sign In; other roles go to their own home. */
export default function AdminLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (session.role !== "ADMINISTRATOR") return <Redirect href={homeFor(session.role) as Href} />;
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="users/index" options={{ title: "", headerTitle: "" }} />
      <Stack.Screen name="users/[id]" options={{ title: "User Details" }} />
      <Stack.Screen name="jobs/index" options={{ title: "Job postings" }} />
      <Stack.Screen name="jobs/[id]" options={{ title: "Job Moderation" }} />
      <Stack.Screen name="verifications/index" options={{ title: "Company verification" }} />
      <Stack.Screen name="verifications/[id]" options={{ title: "Verification Request" }} />
    </Stack>
  );
}
