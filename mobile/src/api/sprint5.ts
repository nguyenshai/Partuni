import { request } from "./client";
import type {
  ApplicationRow,
  Candidate,
  ManagedUser,
  ManagedUserDetail,
  StudentProfile,
  StudentRow,
} from "@/types/api";

export const getProfile = () => request<StudentProfile>("/profile");
export const saveProfile = (body: StudentProfile) =>
  request<StudentProfile>("/profile", { method: "PUT", body });
export const myApplications = () => request<StudentRow[]>("/applications");
export const applicants = (id: string) =>
  request<(ApplicationRow & { applicantName: string })[]>(
    "/recruiter/jobs/" + encodeURIComponent(id) + "/applications",
  );
const candidatePath = (id: string) =>
  "/recruiter/applications/" + encodeURIComponent(id);
export const candidate = (id: string) => request<Candidate>(candidatePath(id));
export const decide = (
  id: string,
  decision: "ACCEPTED" | "REJECTED",
  message: string,
) =>
  request<Candidate>(candidatePath(id) + "/decision", {
    method: "POST",
    body: { decision, message },
  });
export const users = (query: string, role: string, state: string) =>
  request<ManagedUser[]>("/admin/users", { query: { query, role, state } });
export const getUser = (id: string) =>
  request<ManagedUserDetail>("/admin/users/" + encodeURIComponent(id));
export const updateUser = (
  id: string,
  action: "suspend" | "reactivate",
  reason: string,
) =>
  request<ManagedUserDetail>(
    "/admin/users/" + encodeURIComponent(id) + "/" + action,
    { method: "POST", body: { reason } },
  );
