import { Redirect, type Href } from "expo-router";
import { Loading } from "@/shared/components/Screen";
import { useAuth } from "@/features/auth/context/AuthContext";
import { homeFor } from "@/shared/lib/routes";

/** Entry point: wait for the stored session, then open the home of the user's role (or Sign In). */
export default function Index() {
  const { session, loading } = useAuth();
  if (loading) return <Loading label="Starting…" />;
  return <Redirect href={homeFor(session?.role) as Href} />;
}
