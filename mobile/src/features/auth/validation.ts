import { isValidEmail, passwordProblem } from "@/shared/lib/validation";
import type { Role } from "@/shared/types/api";

/** Field errors of the Sign In form; empty when it can be sent. */
export function signInProblems(email: string, password: string): Record<string, string> {
  const problems: Record<string, string> = {};
  if (!email.trim()) problems.email = "Email is required";
  else if (!isValidEmail(email)) problems.email = "Invalid email";
  if (!password) problems.password = "Password is required";
  return problems;
}

/** Field errors of the Register form; empty when it can be sent. */
export function registerProblems(input: {
  fullName: string;
  email: string;
  password: string;
  role: Role | null;
}): Record<string, string> {
  const problems: Record<string, string> = {};
  if (!input.fullName.trim()) problems.fullName = "Full name is required";
  if (!input.email.trim()) problems.email = "Email is required";
  else if (!isValidEmail(input.email)) problems.email = "Invalid email";
  const password = passwordProblem(input.password);
  if (password) problems.password = password;
  if (!input.role) problems.role = "Choose Student or Recruiter";
  return problems;
}
