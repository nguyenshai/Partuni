import { request } from "@/shared/api/client";
import type { LoginRequest, LoginResponse, RegisterRequest } from "@/features/auth/types";

/** POST /auth/register → 201, no body. 400 invalid data, 409 email exists. */
export async function register(body: RegisterRequest): Promise<void> {
  await request<void>("/auth/register", { method: "POST", body, auth: false });
}

/** POST /auth/login → 200 {token, role, userId}. 400 malformed, 401 wrong credentials, 403 suspended. */
export function login(body: LoginRequest): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/login", { method: "POST", body, auth: false });
}
