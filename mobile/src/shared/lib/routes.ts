import type { Role } from "@/shared/types/api";

/** Home screen of each role. Group names are written out because both groups have a `jobs` folder. */
export function homeFor(role: Role | undefined | null): string {
  if (role === "STUDENT") return "/(student)/jobs";
  if (role === "RECRUITER") return "/(recruiter)/jobs";
  if (role === "ADMINISTRATOR") return "/(admin)/users";
  return "/(auth)/sign-in";
}

/** Shared blue header for every stack. */
export const headerOptions = {
  headerStyle: { backgroundColor: "#1d4ed8" },
  headerTintColor: "#ffffff",
  headerTitleStyle: { fontWeight: "600" as const },
  contentStyle: { backgroundColor: "#f8fafc" },
};
