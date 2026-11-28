import { USE_MOCK } from "../config";
import type { LoginRequest, LoginResponse, RegisterRequest, Session } from "../types/auth";
import { api } from "./client";
import { roleFromApi, roleToApi } from "./mappers";
import { mockLogin, mockRegister } from "./mockAuth";

/** POST /auth/login  ->  200 { token, role, userId }  (role is "Student" or "Recruiter") */
export async function login(req: LoginRequest): Promise<Session> {
  if (USE_MOCK) return mockLogin(req);
  const res = await api.post<LoginResponse>("/auth/login", req, { auth: false });
  return { token: res.token, role: roleFromApi(res.role), userId: String(res.userId) };
}

/** POST /auth/register  ->  201 */
export async function register(req: RegisterRequest): Promise<void> {
  if (USE_MOCK) return mockRegister(req);
  await api.post<void>("/auth/register", { ...req, role: roleToApi(req.role) }, { auth: false });
}