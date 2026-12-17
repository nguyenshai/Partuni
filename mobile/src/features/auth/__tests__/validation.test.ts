import { registerProblems, signInProblems } from "@/features/auth/validation";

test("signInProblems_empty_bothRequired", () => {
  expect(signInProblems("", "")).toEqual({ email: "Email is required", password: "Password is required" });
});

test("signInProblems_badEmail_invalid", () => {
  expect(signInProblems("abc", "x")).toEqual({ email: "Invalid email" });
});

test("registerProblems_blankNameAndNoRole", () => {
  const input = { fullName: " ", email: "a@b.co", password: "12345678", role: null };
  expect(registerProblems(input)).toEqual({ fullName: "Full name is required", role: "Choose Student or Recruiter" });
});
