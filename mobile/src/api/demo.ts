// In-memory fixtures for the Sprint 5 UI. Enabled only by EXPO_PUBLIC_USE_MOCKS.
import type {
  ApplicationStatus,
  ManagedUserDetail,
  StudentProfile,
} from "@/types/api";
const seed = (n: number) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const at = "2026-12-06T02:10:00Z";
const job = {
  id: seed(301),
  title: "Nhân viên nhập liệu bán thời gian",
  companyName: "DIGI-TEXX",
  city: "HCMC",
  state: "PUBLISHED",
  visibility: "VISIBLE",
  deadline: "2026-12-31",
  skills: [],
  applicationCount: 2,
  acceptingApplications: true,
  myApplicationId: seed(501),
};
let profile: StudentProfile = {
  fullName: "Trần Thị Lan",
  contactEmail: "student@partuni.test",
  phone: null,
  education: null,
  skills: "Java, SQL",
  experience: null,
  availability: null,
  portfolioLinks: [],
};
const accounts: ManagedUserDetail[] = (
  ["STUDENT", "RECRUITER", "ADMINISTRATOR", "RECRUITER"] as const
).map((role, i) => ({
  accountId: [
    "444bf9ef-21f7-5cdc-a19f-9631d7124984",
    "ef8f9a19-d013-59c7-b89e-127377f4170d",
    seed(101),
    seed(103),
  ][i],
  email:
    ["student", "recruiter", "admin", "recruiter-suspended"][i] +
    "@partuni.test",
  role,
  displayName: [
    profile.fullName,
    job.companyName,
    "Administrator",
    "Quán Cà Phê Mộc",
  ][i],
  state: i === 3 ? "SUSPENDED" : "ACTIVE",
  createdAt: at,
  stateHistory: [],
}));
const entries = [504, 501].map((n, i) => {
  const status: ApplicationStatus = i ? "ACCEPTED" : "PENDING";
  const { portfolioLinks, ...personal } = profile;
  const snapshot = {
    ...personal,
    ...(!i
      ? {
          fullName: "Nguyễn Minh Khoa",
          contactEmail: "student2@partuni.test",
          phone: "0901234567",
        }
      : {}),
  };
  return {
    applicationId: seed(n),
    jobId: job.id,
    jobTitle: job.title,
    companyName: job.companyName,
    jobAvailability: "OPEN",
    submittedAt: at,
    status: status as ApplicationStatus,
    submittedProfile: snapshot,
    portfolioLinks: [],
    coverNote: null,
    cvDisplayName: "Submitted CV",
    cv: { displayName: "Submitted CV" },
    history: [
      {
        status: status as ApplicationStatus,
        changedAt: at,
        message: null as string | null,
      },
    ],
  };
});
type Options = {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
};
export function demoRequest(
  path: string,
  options: Options,
  token: string | null,
) {
  const body = (options.body ?? {}) as Record<string, string>,
    query = options.query ?? {};
  const fail = (status: number, message: string): never => {
    throw Object.assign(new Error(message), { status });
  };
  const me = accounts.find((u) => "demo-" + u.accountId === token);
  if (path === "/auth/login") {
    const u = accounts.find((x) => x.email === body.email);
    if (!u || body.password !== "PartUniDemo")
      return fail(401, "Use a demo account and password PartUniDemo.");
    if (u.state === "SUSPENDED") return fail(403, "Account suspended.");
    return { token: "demo-" + u.accountId, userId: u.accountId, role: u.role };
  }
  if (!me || me.state !== "ACTIVE") return fail(401, "Sign in again.");
  const role = path.startsWith("/admin/")
    ? "ADMINISTRATOR"
    : path.startsWith("/recruiter/")
      ? "RECRUITER"
      : "STUDENT";
  if (me.role !== role) return fail(403, "Access denied.");
  if (path === "/profile") {
    if (options.method === "PUT") {
      const next = options.body as StudentProfile;
      if (!next.fullName.trim() || !/^\S+@\S+\.\S+$/.test(next.contactEmail))
        return fail(400, "Enter a name and valid email.");
      const { complete: _complete, ...saved } = next;
      profile = { ...saved };
    }
    return {
      ...profile,
      complete: Boolean(
        profile.fullName.trim() && /^\S+@\S+\.\S+$/.test(profile.contactEmail),
      ),
    };
  }
  if (path === "/jobs" || path === "/recruiter/jobs") return [job];
  if (path === "/jobs/" + job.id || path === "/recruiter/jobs/" + job.id)
    return job;
  if (path === "/cvs") return [];
  const own = entries.filter((e) => e.applicationId === seed(501));
  if (path === "/applications") return own;
  if (path.startsWith("/applications/"))
    return (
      own.find((e) => path === "/applications/" + e.applicationId) ??
      fail(404, "Application unavailable.")
    );
  if (path === "/recruiter/jobs/" + job.id + "/applications")
    return entries.map((e) => ({
      ...e,
      applicantName: e.submittedProfile.fullName,
    }));
  if (path.startsWith("/recruiter/applications/")) {
    const a = entries.find((e) => e.applicationId === path.split("/")[3]);
    if (!a) return fail(404, "Applicant unavailable.");
    if (path.endsWith("/decision")) {
      if (a.status !== "PENDING") return fail(409, "Already decided.");
      if (body.decision !== "ACCEPTED" && body.decision !== "REJECTED")
        return fail(400, "Invalid decision.");
      a.status = body.decision;
      a.history.push({
        status: a.status,
        changedAt: new Date().toISOString(),
        message: body.message || null,
      });
    }
    return a;
  }
  if (path === "/admin/users")
    return accounts.filter(
      (u) =>
        (!query.role || u.role === query.role) &&
        (!query.state || u.state === query.state) &&
        (u.email + " " + u.displayName)
          .toLowerCase()
          .includes(String(query.query ?? "").toLowerCase()),
    );
  if (path.startsWith("/admin/users/")) {
    const u = accounts.find((x) => x.accountId === path.split("/")[3]);
    if (!u) return fail(404, "Account unavailable.");
    if (options.method === "POST") {
      const target = path.endsWith("/suspend") ? "SUSPENDED" : "ACTIVE";
      if (me === u) return fail(400, "Cannot suspend your own account.");
      if (target === u.state)
        return fail(409, "Account already in this state.");
      u.stateHistory.unshift({
        fromState: u.state,
        toState: target,
        adminEmail: me.email,
        changedAt: new Date().toISOString(),
        reason:
          body.reason ||
          (target === "ACTIVE"
            ? "Reactivated by an administrator"
            : "Violated app policy"),
      });
      u.state = target;
    }
    return u;
  }
  return fail(404, "This action needs the real backend.");
}
