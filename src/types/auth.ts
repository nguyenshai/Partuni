export type Role = "STUDENT" | "RECRUITER" | "ADMIN";
export type RegisterRole = "STUDENT" | "RECRUITER";

export interface Session {
  token: string;
  role: string;
  userId: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: RegisterRole;
}

// Response of POST /auth/login (agreed contract)
export interface LoginResponse {
  token: string;
  role: Role;
  userId: string | number;
}
