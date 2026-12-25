import { render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";

import { useAuth } from "@/features/auth/context/AuthContext";

jest.mock("expo-router", () => require("../helpers/ui"));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));
jest.mock("react-native-safe-area-context", () => require("react-native-safe-area-context/jest/mock").default);
jest.mock("../../../global.css", () => ({}), { virtual: true });
jest.mock("@/features/auth/context/AuthContext", () => ({
  useAuth: jest.fn(),
  AuthProvider: ({ children }: { children: unknown }) => children,
}));

const signedIn = (role: string | null, loading = false) =>
  jest.mocked(useAuth).mockReturnValue({ session: role ? { role } : null, loading } as never);

const groups: [string, ComponentType, string, string][] = [
  ["student", require("../../../app/(student)/_layout").default, "STUDENT", "jobs/[id]/apply"],
  ["recruiter", require("../../../app/(recruiter)/_layout").default, "RECRUITER", "jobs/editor"],
  ["admin", require("../../../app/(admin)/_layout").default, "ADMINISTRATOR", "users/[id]"],
];

describe.each(groups)("%s route group", (_name, Layout, role, child) => {
  test("shows a spinner while the session loads", async () => {
    signedIn(null, true);
    await render(<Layout />);
    expect(screen.getByText("Loading…")).toBeTruthy();
  });
  test("sends signed-out users to Sign In", async () => {
    signedIn(null);
    await render(<Layout />);
    expect(screen.getByText("redirect:/(auth)/sign-in")).toBeTruthy();
  });
  test("sends another role away", async () => {
    signedIn(role === "STUDENT" ? "RECRUITER" : "STUDENT");
    await render(<Layout />);
    expect(screen.getByText(/^redirect:/)).toBeTruthy();
  });
  test("opens its own screens", async () => {
    signedIn(role);
    await render(<Layout />);
    expect(screen.getByText(child)).toBeTruthy();
  });
});

test("auth group: loading, signed in, signed out", async () => {
  const Layout = require("../../../app/(auth)/_layout").default;
  signedIn(null, true);
  await render(<Layout />);
  expect(screen.getByText("Loading…")).toBeTruthy();
  signedIn("STUDENT");
  await render(<Layout />);
  expect(screen.getByText(/^redirect:/)).toBeTruthy();
  signedIn(null);
  await render(<Layout />);
  expect(screen.getByText("sign-in")).toBeTruthy();
});

test("entry point waits, then redirects", async () => {
  const Index = require("../../../app/index").default;
  signedIn(null, true);
  await render(<Index />);
  expect(screen.getByText("Starting…")).toBeTruthy();
  signedIn(null);
  await render(<Index />);
  expect(screen.getByText(/^redirect:/)).toBeTruthy();
});

test("tab bars list their tabs", async () => {
  for (const [path, tab] of [["student", "applications/index"], ["recruiter", "company"]] as const) {
    const Tabs = path === "student" ? require("../../../app/(student)/(tabs)/_layout").default : require("../../../app/(recruiter)/(tabs)/_layout").default;
    await render(<Tabs />);
    expect(screen.getByText(tab)).toBeTruthy();
  }
});

test("root layout and every route file load", async () => {
  const Root = require("../../../app/_layout").default;
  await render(<Root />);
  expect(screen.getByText("(admin)")).toBeTruthy();
  for (const load of [
    () => require("../../../app/(admin)/jobs/[id]"), () => require("../../../app/(admin)/jobs/index"),
    () => require("../../../app/(admin)/users/[id]"), () => require("../../../app/(admin)/users/index"),
    () => require("../../../app/(admin)/verifications/[id]"), () => require("../../../app/(admin)/verifications/index"),
    () => require("../../../app/(auth)/register"), () => require("../../../app/(auth)/sign-in"),
    () => require("../../../app/(recruiter)/(tabs)/company"), () => require("../../../app/(recruiter)/(tabs)/jobs/index"),
    () => require("../../../app/(recruiter)/applicants/[id]"), () => require("../../../app/(recruiter)/applicants/index"),
    () => require("../../../app/(recruiter)/jobs/editor"), () => require("../../../app/(student)/(tabs)/applications/index"),
    () => require("../../../app/(student)/(tabs)/jobs/index"), () => require("../../../app/(student)/(tabs)/profile"),
    () => require("../../../app/(student)/applications/[id]"), () => require("../../../app/(student)/cvs"),
    () => require("../../../app/(student)/jobs/[id]/apply"), () => require("../../../app/(student)/jobs/[id]/index"),
    () => require("../../../app/(student)/scan-cv"),
  ]) expect(load().default).toEqual(expect.any(Function));
});
