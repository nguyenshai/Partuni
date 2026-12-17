import { Redirect, Stack, type Href } from "expo-router";
import { Loading } from "@/shared/components/Screen";
import { useAuth } from "@/features/auth/context/AuthContext";
import { headerOptions, homeFor } from "@/shared/lib/routes";

export default function AuthLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  // Already signed in: go to the role's home.
  if (session) return <Redirect href={homeFor(session.role) as Href} />;
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen name="sign-in" options={{ title: "Sign in" }} />
      <Stack.Screen name="register" options={{ title: "Create account" }} />
    </Stack>
  );
}
