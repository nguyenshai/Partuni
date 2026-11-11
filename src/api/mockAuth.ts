import type { LoginRequest, RegisterRequest, Role, Session } from "../types/auth";
import { ApiError } from "./errors";

interface MockUser {
  fullName: string;
  password: string;
  role: Role;
  userId: string;
  suspended?: boolean;
}

// Test accounts (mock mode only)
const users = new Map<string, MockUser>([
  ["student@test.com", { fullName: "Test Student", password: "Password1", role: "STUDENT", userId: "1" }],
  ["recruiter@test.com", { fullName: "Test Recruiter", password: "Password1", role: "RECRUITER", userId: "2" }],
  ["suspended@test.com", { fullName: "Suspended User", password: "Password1", role: "STUDENT", userId: "3", suspended: true }],
]);

const delay = (ms = 600) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const keyOf = (email: string) => email.trim().toLowerCase();

export async function mockLogin(req: LoginRequest): Promise<Session> {
  await delay();
  const user = users.get(keyOf(req.email));
  if (!user || user.password !== req.password) throw new ApiError("unauthorized", 401, undefined, false);
  if (user.suspended) throw new ApiError("forbidden", 403, undefined, false);
  return { token: `mock-token-${user.userId}`, role: user.role, userId: user.userId };
}

export async function mockRegister(req: RegisterRequest): Promise<void> {
  await delay();
  const key = keyOf(req.email);
  if (users.has(key)) throw new ApiError("conflict", 409, undefined, false);
  users.set(key, {
    fullName: req.fullName,
    password: req.password,
    role: req.role,
    userId: String(users.size + 1),
  });
}
