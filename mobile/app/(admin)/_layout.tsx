import { SignOutButton } from "@/components/HeaderButton";
import { Redirect, Stack, type Href } from "expo-router";
import { Loading } from "@/components/Screen";
import { useAuth } from "@/context/AuthContext";
import { headerOptions, homeFor } from "@/lib/routes";

/** Administrator screens. Signed-out users go to Sign In; other roles go to their own home. */
export default function AdminLayout() {
  const { session, loading } = useAuth();
  if (loading) return <Loading />;
  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (session.role !== "ADMINISTRATOR")
    return <Redirect href={homeFor(session.role) as Href} />;
  return (
    <Stack screenOptions={headerOptions}>
      <Stack.Screen
        name="users"
        options={{
          title: "Manage users",
          headerRight: () => <SignOutButton />,
        }}
      />
      <Stack.Screen name="account" options={{ title: "Account details" }} />
    </Stack>
  );
}
