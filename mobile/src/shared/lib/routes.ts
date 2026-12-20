import type { Role } from "@/shared/types/api";
import { colors } from "@/shared/theme";

/** Home screen of each role. Group names are written out because both groups have a `jobs` folder. */
export function homeFor(role: Role | undefined | null): string {
  if (role === "STUDENT") return "/(student)/jobs";
  if (role === "RECRUITER") return "/(recruiter)/jobs";
  if (role === "ADMINISTRATOR") return "/(admin)/users";
  return "/(auth)/sign-in";
}

/** Shared light header for every stack (Figma: dark title and back arrow on the page background). */
export const headerOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.ink,
  headerTitleStyle: { fontWeight: "600" as const },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.background },
};

/** Bottom tab bar from Figma, with the active label in the primary colour. */
export const tabBarOptions = {
  ...headerOptions,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.muted,
  tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.outline, minHeight: 56 },
  tabBarLabelStyle: { fontSize: 12, fontWeight: "500" as const, marginBottom: 6 },
  tabBarIconStyle: { display: "none" as const }, // text-only: no icon package is installed yet
};
