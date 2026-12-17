import type { Role } from "@/shared/types/api";

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  token: string;
  role: Role;
  userId: string;
}
