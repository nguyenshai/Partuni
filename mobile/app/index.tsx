import { Redirect, type Href } from "expo-router";
import { Loading } from "@/components/Screen";
import { useAuth } from "@/context/AuthContext";
import { homeFor } from "@/lib/routes";

/** Entry point: wait for the stored session, then open the home of the user's role (or Sign In). */
export default function Index() {
  const { session, loading } = useAuth();
  if (loading) return <Loading label="Starting…" />;
  return <Redirect href={homeFor(session?.role) as Href} />;
}
