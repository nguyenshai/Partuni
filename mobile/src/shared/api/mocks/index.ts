import { ApiError, type ApiResult } from "../client";
import { isValidEmail, isValidPhone, normalizePhone, PHONE_MESSAGE } from "@/shared/lib/validation";
import type { ApplicantSummary, RecruiterApplicationDetail } from "@/features/applicants/types";
import type { ApplicationListItem, StudentApplicationDetail } from "@/features/applications/types";
import type { ApplicationStatus, JobAvailability, Role, StudentProfile, StudentProfileInput } from "@/shared/types/api";
import type { RecruiterJobSummary } from "@/features/postings/types";
import type { UserDetail, UserSummary } from "@/features/admin/types";
import type { LoginResponse } from "@/features/auth/types";
import {
  ADMIN_ID,
  makeAccounts,
  makeApplications,
  makeJobs,
  makeProfiles,
  type MockAccount,
  type MockApplication,
  type MockJob,
} from "./fixtures";

/**
 * Fake-data mode (EXPO_PUBLIC_USE_MOCKS=true, development builds only). `mockRequest` answers the
 * v1.2 routes from an in-memory copy of the seed data, so decisions, suspensions and profile saves
 * last until the app restarts. Status codes, check orders and messages follow docs/api.md and the
 * backend. PDF routes (.../cv) are not mocked here.
 */

const TOKEN_PREFIX = "mock-token-";
const STATUSES: ApplicationStatus[] = ["PENDING", "ACCEPTED", "REJECTED"];
const ROLES: Role[] = ["STUDENT", "RECRUITER", "ADMINISTRATOR"];
const REASON_MAX = 500;
const MESSAGE_MAX = 500;
const DEFAULT_SUSPEND_REASON = "Violated app policy";
const DEFAULT_REACTIVATE_REASON = "Reactivated by an administrator";

type Query = Record<string, string | number | undefined> | undefined;
type Ctx = { actor: MockAccount; params: string[]; body: unknown; query: Query };
type Route = {
  method: string;
  pattern: RegExp;
  /** Role that may call the route. Undefined = public (login). */
  role?: Role;
  handler: (ctx: Ctx) => ApiResult<unknown>;
};

let accounts: MockAccount[] = makeAccounts();
let jobs: MockJob[] = makeJobs();
let applications: MockApplication[] = makeApplications();
let profiles: Record<string, StudentProfileInput> = makeProfiles();

/** Test-only: puts the in-memory state back to the seed data. */
export function resetMocks(): void {
  accounts = makeAccounts();
  jobs = makeJobs();
  applications = makeApplications();
  profiles = makeProfiles();
}

// ---------- helpers ----------

const ok = (data: unknown, status = 200): ApiResult<unknown> => ({ status, data: clone(data) });
/** Deep copy, so a screen can never change the fake database by mutating a response. */
function clone<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}
const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const bodyOf = (b: unknown): Record<string, unknown> => (b && typeof b === "object" ? (b as Record<string, unknown>) : {});

function accountById(accountId: string): MockAccount | undefined {
  return accounts.find((a) => a.accountId === accountId);
}

function availabilityOf(job: MockJob): JobAvailability {
  const owner = accountById(job.ownerId);
  return owner?.state === "SUSPENDED" ? "UNAVAILABLE" : job.baseAvailability;
}

function jobOf(jobId: string): MockJob {
  const job = jobs.find((j) => j.id === jobId);
  if (!job) throw new ApiError(404, "Job not found");
  return job;
}

/** Student side: 404 unless the application belongs to the caller. */
function ownApplication(actor: MockAccount, applicationId: string): MockApplication {
  const a = applications.find((x) => x.applicationId === applicationId && x.studentId === actor.accountId);
  if (!a) throw new ApiError(404, "Application not found");
  return a;
}

/** Recruiter side: 404 unless the application is on one of the caller's jobs (existence not revealed). */
function applicationOnMyJob(actor: MockAccount, applicationId: string): MockApplication {
  const a = applications.find((x) => x.applicationId === applicationId);
  if (!a || jobOf(a.jobId).ownerId !== actor.accountId) throw new ApiError(404, "Application not found");
  return a;
}

function statusParam(query: Query): ApplicationStatus | undefined {
  const raw = query?.status;
  if (raw === undefined || raw === "") return undefined;
  if (!STATUSES.includes(raw as ApplicationStatus)) {
    throw new ApiError(400, "Invalid data: status", { status: "Must be PENDING, ACCEPTED or REJECTED" });
  }
  return raw as ApplicationStatus;
}

function recruiterDetail(a: MockApplication): RecruiterApplicationDetail {
  return {
    applicationId: a.applicationId,
    jobId: a.jobId,
    jobTitle: jobOf(a.jobId).title,
    status: a.status,
    submittedAt: a.submittedAt,
    coverNote: a.coverNote,
    submittedProfile: a.submittedProfile,
    portfolioLinks: a.portfolioLinks,
    cv: { displayName: a.cvDisplayName, originalFilename: a.cvOriginalFilename, sizeBytes: a.cvSizeBytes },
    history: a.history,
  };
}

function studentDetail(a: MockApplication): StudentApplicationDetail {
  const job = jobOf(a.jobId);
  return {
    applicationId: a.applicationId,
    jobId: a.jobId,
    jobTitle: job.title,
    companyName: job.companyName,
    status: a.status,
    submittedAt: a.submittedAt,
    cvVersionId: a.cvVersionId,
    coverNote: a.coverNote,
    jobAvailability: availabilityOf(job),
    cvDisplayName: a.cvDisplayName,
    submittedProfile: a.submittedProfile,
    portfolioLinks: a.portfolioLinks,
    history: a.history,
  };
}

const newestFirst = <T>(items: T[], at: (item: T) => string): T[] =>
  [...items].sort((x, y) => (at(x) < at(y) ? 1 : at(x) > at(y) ? -1 : 0));

function summaryOf(a: MockAccount): UserSummary {
  return {
    accountId: a.accountId,
    email: a.email,
    role: a.role,
    state: a.state,
    displayName: a.displayName,
    createdAt: a.createdAt,
  };
}
function userDetail(a: MockAccount): UserDetail {
  return { ...summaryOf(a), stateHistory: a.stateHistory };
}

function userOf(userId: string): MockAccount {
  const a = accountById(userId);
  if (!a) throw new ApiError(404, "User not found");
  return a;
}

function reasonOf(body: unknown, fallback: string): string {
  const r = text(bodyOf(body).reason) ?? fallback;
  if (r.length > REASON_MAX) {
    throw new ApiError(400, "The reason is longer than 500 characters", { reason: "At most 500 characters" });
  }
  return r;
}

function profileOf(accountId: string): StudentProfile {
  const p = profiles[accountId] ?? {
    fullName: "",
    contactEmail: "",
    phone: null,
    education: null,
    skills: null,
    experience: null,
    availability: null,
    portfolioLinks: [],
  };
  return { ...p, complete: p.fullName !== "" && isValidEmail(p.contactEmail) };
}

/** Same rules as the backend's PUT /profile, with the same field messages. */
function validatedProfile(raw: unknown): StudentProfileInput {
  const b = bodyOf(raw);
  const errors: Record<string, string> = {};

  const fullName = text(b.fullName);
  if (!fullName) errors.fullName = "Required";
  else if (fullName.length > 200) errors.fullName = "At most 200 characters";

  const contactEmail = text(b.contactEmail);
  if (!contactEmail) errors.contactEmail = "Required";
  else if (contactEmail.length > 254 || !isValidEmail(contactEmail)) errors.contactEmail = "Invalid email";

  let phone = text(b.phone);
  if (phone) {
    phone = normalizePhone(phone);
    if (!isValidPhone(phone)) errors.phone = PHONE_MESSAGE;
  }

  const free = (name: "education" | "skills" | "experience" | "availability"): string | null => {
    const v = text(b[name]);
    if (v && v.length > 2000) errors[name] = "At most 2000 characters";
    return v;
  };
  const education = free("education");
  const skills = free("skills");
  const experience = free("experience");
  const availability = free("availability");

  const rawLinks = Array.isArray(b.portfolioLinks) ? b.portfolioLinks : [];
  if (rawLinks.length > 10) errors.portfolioLinks = "At most 10 links";
  const portfolioLinks = rawLinks.slice(0, 10).map((l, i) => {
    const link = bodyOf(l);
    const label = text(link.label);
    const url = text(link.url);
    if (!label) errors[`portfolioLinks[${i}].label`] = "Required";
    else if (label.length > 100) errors[`portfolioLinks[${i}].label`] = "At most 100 characters";
    if (!url) errors[`portfolioLinks[${i}].url`] = "Required";
    else if (url.length > 2048 || !/^https?:\/\/\S+$/i.test(url)) {
      errors[`portfolioLinks[${i}].url`] = "Must be an http or https link (at most 2048 characters)";
    }
    return { label: label ?? "", url: url ?? "" };
  });

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, "Invalid data: " + Object.keys(errors).join(", "), errors);
  }
  return { fullName: fullName!, contactEmail: contactEmail!, phone, education, skills, experience, availability, portfolioLinks };
}

// ---------- routes ----------

const routes: Route[] = [
  {
    method: "POST",
    pattern: /^\/auth\/login$/,
    handler: ({ body }) => {
      const b = bodyOf(body);
      const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : "";
      const password = typeof b.password === "string" ? b.password : "";
      if (!email || !password) {
        throw new ApiError(400, "Invalid data: email, password", {
          ...(email ? {} : { email: "Required" }),
          ...(password ? {} : { password: "Required" }),
        });
      }
      // Credentials first, then the account state: a suspension is never revealed to a wrong password.
      const account = accounts.find((a) => a.email === email && a.password === password);
      if (!account) throw new ApiError(401, "Wrong email or password");
      if (account.state === "SUSPENDED") throw new ApiError(403, "This account is suspended");
      const res: LoginResponse = { token: TOKEN_PREFIX + account.accountId, role: account.role, userId: account.accountId };
      return ok(res);
    },
  },

  // ----- student: profile (UC03) and applications (UC10) -----
  {
    method: "GET",
    pattern: /^\/profile$/,
    role: "STUDENT",
    handler: ({ actor }) => ok(profileOf(actor.accountId)),
  },
  {
    method: "PUT",
    pattern: /^\/profile$/,
    role: "STUDENT",
    handler: ({ actor, body }) => {
      profiles[actor.accountId] = validatedProfile(body);
      return ok(profileOf(actor.accountId));
    },
  },
  {
    method: "GET",
    pattern: /^\/applications$/,
    role: "STUDENT",
    handler: ({ actor, query }) => {
      const status = statusParam(query);
      const mine = applications.filter((a) => a.studentId === actor.accountId && (!status || a.status === status));
      const items: ApplicationListItem[] = newestFirst(mine, (a) => a.submittedAt).map((a) => {
        const job = jobOf(a.jobId);
        return {
          applicationId: a.applicationId,
          jobId: a.jobId,
          jobTitle: job.title,
          companyName: job.companyName,
          status: a.status,
          submittedAt: a.submittedAt,
          jobAvailability: availabilityOf(job),
        };
      });
      return ok(items);
    },
  },
  {
    method: "GET",
    pattern: /^\/applications\/([^/]+)$/,
    role: "STUDENT",
    handler: ({ actor, params }) => ok(studentDetail(ownApplication(actor, params[0]))),
  },

  // ----- recruiter: applicants (UC13-UC15) -----
  {
    method: "GET",
    pattern: /^\/recruiter\/jobs$/,
    role: "RECRUITER",
    handler: ({ actor, query }) => {
      const state = query?.state;
      const list: RecruiterJobSummary[] = jobs
        .filter((j) => j.ownerId === actor.accountId && (!state || j.state === state))
        .map((j) => ({
          id: j.id,
          title: j.title,
          state: j.state,
          visibility: j.visibility,
          deadline: j.deadline,
          expired: j.baseAvailability === "EXPIRED",
          applicationCount: applications.filter((a) => a.jobId === j.id).length,
        }));
      return ok(list);
    },
  },
  {
    method: "GET",
    pattern: /^\/recruiter\/jobs\/([^/]+)\/applications$/,
    role: "RECRUITER",
    handler: ({ actor, params, query }) => {
      const job = jobOf(params[0]);
      if (job.ownerId !== actor.accountId) throw new ApiError(403, "You are not allowed to do this.");
      const status = statusParam(query);
      const rows = applications.filter((a) => a.jobId === job.id && (!status || a.status === status));
      const items: ApplicantSummary[] = newestFirst(rows, (a) => a.submittedAt).map((a) => ({
        applicationId: a.applicationId,
        applicantName: a.submittedProfile.fullName,
        submittedAt: a.submittedAt,
        status: a.status,
      }));
      return ok(items);
    },
  },
  {
    method: "GET",
    pattern: /^\/recruiter\/applications\/([^/]+)$/,
    role: "RECRUITER",
    handler: ({ actor, params }) => ok(recruiterDetail(applicationOnMyJob(actor, params[0]))),
  },
  {
    method: "POST",
    pattern: /^\/recruiter\/applications\/([^/]+)\/decision$/,
    role: "RECRUITER",
    handler: ({ actor, params, body }) => {
      // Check order: 404, then 400, then 409.
      const a = applicationOnMyJob(actor, params[0]);
      const b = bodyOf(body);
      const errors: Record<string, string> = {};
      const decision = typeof b.decision === "string" ? b.decision.trim() : "";
      if (decision !== "ACCEPTED" && decision !== "REJECTED") errors.decision = "Must be ACCEPTED or REJECTED";
      const message = text(b.message);
      if (message && message.length > MESSAGE_MAX) errors.message = "At most 500 characters";
      if (Object.keys(errors).length > 0) {
        throw new ApiError(400, "Invalid data: " + Object.keys(errors).join(", "), errors);
      }
      if (a.status !== "PENDING") {
        throw new ApiError(409, "This application has already been decided. Reload it to see its status.");
      }
      a.status = decision as ApplicationStatus;
      a.history.push({ status: a.status, changedAt: now(), message });
      return ok(recruiterDetail(a));
    },
  },

  // ----- administrator: users (UC17) -----
  {
    method: "GET",
    pattern: /^\/admin\/users$/,
    role: "ADMINISTRATOR",
    handler: ({ query }) => {
      const role = query?.role === undefined || query.role === "" ? undefined : String(query.role);
      const state = query?.state === undefined || query.state === "" ? undefined : String(query.state);
      if (role !== undefined && !ROLES.includes(role as Role)) {
        throw new ApiError(400, "Invalid data: role", { role: "Must be STUDENT, RECRUITER or ADMINISTRATOR" });
      }
      if (state !== undefined && state !== "ACTIVE" && state !== "SUSPENDED") {
        throw new ApiError(400, "Invalid data: state", { state: "Must be ACTIVE or SUSPENDED" });
      }
      const q = String(query?.query ?? "").trim().toLowerCase();
      const found = accounts.filter(
        (a) =>
          (!role || a.role === role) &&
          (!state || a.state === state) &&
          (!q || a.email.toLowerCase().includes(q) || (a.displayName ?? "").toLowerCase().includes(q)),
      );
      return ok(newestFirst(found, (a) => a.createdAt).map(summaryOf));
    },
  },
  {
    method: "GET",
    pattern: /^\/admin\/users\/([^/]+)$/,
    role: "ADMINISTRATOR",
    handler: ({ params }) => ok(userDetail(userOf(params[0]))),
  },
  {
    method: "POST",
    pattern: /^\/admin\/users\/([^/]+)\/suspend$/,
    role: "ADMINISTRATOR",
    handler: ({ actor, params, body }) => {
      // Check order: 404, then 400 (own account, reason too long), then 409.
      const target = userOf(params[0]);
      if (target.accountId === actor.accountId) throw new ApiError(400, "You cannot suspend your own account");
      const reason = reasonOf(body, DEFAULT_SUSPEND_REASON);
      if (target.state === "SUSPENDED") throw new ApiError(409, "This account is already suspended");
      target.state = "SUSPENDED";
      target.stateHistory.unshift({
        fromState: "ACTIVE",
        toState: "SUSPENDED",
        reason,
        adminEmail: actor.email,
        changedAt: now(),
      });
      return ok(userDetail(target));
    },
  },
  {
    method: "POST",
    pattern: /^\/admin\/users\/([^/]+)\/reactivate$/,
    role: "ADMINISTRATOR",
    handler: ({ actor, params, body }) => {
      // Check order: 404, then 400 (reason too long), then 409.
      const target = userOf(params[0]);
      const reason = reasonOf(body, DEFAULT_REACTIVATE_REASON);
      if (target.state === "ACTIVE") throw new ApiError(409, "This account is already active");
      target.state = "ACTIVE";
      target.stateHistory.unshift({
        fromState: "SUSPENDED",
        toState: "ACTIVE",
        reason,
        adminEmail: actor.email,
        changedAt: now(),
      });
      return ok(userDetail(target));
    },
  },
];

/** The account behind a mock token, or undefined for no or an unknown token. */
function accountOfToken(token: string | null | undefined): MockAccount | undefined {
  if (!token || !token.startsWith(TOKEN_PREFIX)) return undefined;
  return accountById(token.slice(TOKEN_PREFIX.length));
}

/** Who answers when nobody is signed in: the first active account with the route's role (seed accounts). */
function defaultActor(role: Role): MockAccount {
  return accounts.find((a) => a.role === role && a.state === "ACTIVE") ?? accounts.find((a) => a.accountId === ADMIN_ID)!;
}

/**
 * Answers one request from the fake data, or returns undefined when the route is not mocked (the real
 * request then runs). Throws ApiError like the real client. `token` is the bearer token: mocked
 * responses answer as that signed-in account; with no mock token the seed account of the route's role is used.
 * A suspended account's token gets 401, like the real server.
 */
export function mockRequest(
  method: string,
  path: string,
  body?: unknown,
  query?: Query,
  token?: string | null,
): ApiResult<unknown> | undefined {
  for (const route of routes) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (!match) continue;

    let actor: MockAccount;
    if (route.role) {
      const signedIn = accountOfToken(token);
      if (signedIn && signedIn.state === "SUSPENDED") {
        throw new ApiError(401, "Your session has expired. Please sign in again.");
      }
      if (signedIn && signedIn.role !== route.role) throw new ApiError(403, "You are not allowed to do this.");
      actor = signedIn ?? defaultActor(route.role);
    } else {
      actor = defaultActor("ADMINISTRATOR");
    }
    return route.handler({ actor, params: match.slice(1).map(decodeURIComponent), body, query });
  }
  return undefined;
}
