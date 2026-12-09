import { useSegments } from "expo-router";
const screens: Record<string, string> = {
  "(auth)/sign-in": "signIn",
  "(auth)/register": "register",
  "(student)/jobs": "explore",
  "(student)/jobs/[id]": "job",
  "(student)/jobs/[id]/apply": "apply",
  "(student)/applications": "myApplications",
  "(student)/applications/[id]": "application",
  "(student)/cvs": "cvs",
  "(student)/profile": "profile",
  "(recruiter)/jobs": "postings",
  "(recruiter)/jobs/editor": "editor",
  "(recruiter)/company": "company",
  "(recruiter)/applicants": "applicants",
  "(recruiter)/candidate": "candidate",
  "(admin)/account": "account",
  "(admin)/users": "users",
};
export function elementName(label: string) {
  const words = label.match(/[a-z0-9]+/gi) ?? [];
  return words
    .map((word, i) =>
      i
        ? word[0].toUpperCase() + word.slice(1).toLowerCase()
        : word.toLowerCase(),
    )
    .join("");
}
export function useTestId(label: string) {
  const route = useSegments()
    .join("/")
    .replace(/\/index$/, "");
  return (screens[route] ?? "app") + "." + elementName(label);
}
