import { Redirect } from "expo-router";
import { useAuth } from "../auth/AuthContext";

/**
 * Entry route "/": sends the user to the right place.
 * signed out -> Sign In; STUDENT -> Explore; RECRUITER -> Jobs.
 */
export default function Index() {
  const { status, session } = useAuth();

  if (status === "signedOut") return <Redirect href="/sign-in" />;
  if (session?.role === "STUDENT") return <Redirect href="/explore" />;
  if (session?.role === "RECRUITER") return <Redirect href="/jobs" />;
  return null;
}