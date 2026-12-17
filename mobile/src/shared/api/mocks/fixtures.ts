import type { AccountState, StateChange } from "@/features/admin/types";
import type { ApplicationStatus, JobAvailability, JobState, PortfolioLink, Role, StatusHistoryEntry, StudentProfileInput, SubmittedProfile, Visibility } from "@/shared/types/api";

/**
 * Fake data for EXPO_PUBLIC_USE_MOCKS=true. Every ID, name and state comes from docs/test/test-data.md
 * (seed data), so the fake data and the real seeded backend tell the same story. Update this file in
 * the same commit as src/shared/types/api.ts when the contract changes (R2).
 */

const id = (n: number) => `00000000-0000-4000-8000-000000000${n}`;

export const ADMIN_ID = id(101);
export const STUDENT_ID = "444bf9ef-21f7-5cdc-a19f-9631d7124984";
export const STUDENT2_ID = id(102);
export const SUSPENDED_STUDENT_ID = id(3);
export const RECRUITER_ID = "ef8f9a19-d013-59c7-b89e-127377f4170d";
export const SUSPENDED_RECRUITER_ID = id(103);

export type MockAccount = {
  accountId: string;
  email: string;
  password: string;
  role: Role;
  state: AccountState;
  displayName: string | null;
  createdAt: string;
  /** Newest first, as the API returns it. */
  stateHistory: StateChange[];
};

export type MockJob = {
  id: string;
  title: string;
  companyName: string;
  ownerId: string;
  state: JobState;
  visibility: Visibility;
  deadline: string | null;
  /** Availability while the owner is ACTIVE and the job is visible. */
  baseAvailability: JobAvailability;
};

export type MockApplication = {
  applicationId: string;
  studentId: string;
  jobId: string;
  status: ApplicationStatus;
  submittedAt: string;
  cvVersionId: string;
  cvDisplayName: string;
  cvOriginalFilename: string;
  cvSizeBytes: number;
  coverNote: string | null;
  submittedProfile: SubmittedProfile;
  portfolioLinks: PortfolioLink[];
  /** Oldest first. */
  history: StatusHistoryEntry[];
};

const PASSWORD_STUDENT = "PartUniStudent!2026";
const PASSWORD_RECRUITER = "PartUniRecruiter!2026";
const PASSWORD_ADMIN = "PartUniAdmin!2026";

export function makeAccounts(): MockAccount[] {
  return [
    {
      accountId: ADMIN_ID,
      email: "admin@partuni.test",
      password: PASSWORD_ADMIN,
      role: "ADMINISTRATOR",
      state: "ACTIVE",
      displayName: null,
      createdAt: "2026-12-01T00:00:00Z",
      stateHistory: [],
    },
    {
      accountId: STUDENT_ID,
      email: "student@partuni.test",
      password: PASSWORD_STUDENT,
      role: "STUDENT",
      state: "ACTIVE",
      displayName: "Trần Thị Lan",
      createdAt: "2026-12-01T02:30:00Z",
      stateHistory: [],
    },
    {
      accountId: RECRUITER_ID,
      email: "recruiter@partuni.test",
      password: PASSWORD_RECRUITER,
      role: "RECRUITER",
      state: "ACTIVE",
      displayName: "DIGI-TEXX VIETNAM LTD.",
      createdAt: "2026-12-01T02:40:00Z",
      stateHistory: [],
    },
    {
      accountId: STUDENT2_ID,
      email: "student2@partuni.test",
      password: PASSWORD_STUDENT,
      role: "STUDENT",
      state: "ACTIVE",
      displayName: "Nguyễn Minh Khoa",
      createdAt: "2026-12-02T01:00:00Z",
      stateHistory: [],
    },
    {
      accountId: SUSPENDED_STUDENT_ID,
      email: "suspended@partuni.test",
      password: PASSWORD_STUDENT,
      role: "STUDENT",
      state: "SUSPENDED",
      displayName: null,
      createdAt: "2026-12-05T01:00:00Z",
      stateHistory: [
        {
          fromState: "ACTIVE",
          toState: "SUSPENDED",
          reason: "Violated app policy",
          adminEmail: "admin@partuni.test",
          changedAt: "2026-12-05T02:00:00Z",
        },
      ],
    },
    {
      accountId: SUSPENDED_RECRUITER_ID,
      email: "recruiter-suspended@partuni.test",
      password: PASSWORD_RECRUITER,
      role: "RECRUITER",
      state: "SUSPENDED",
      displayName: "Quán Cà Phê Mộc",
      createdAt: "2026-12-06T01:02:00Z",
      stateHistory: [
        {
          fromState: "ACTIVE",
          toState: "SUSPENDED",
          reason: "Đăng tin tuyển dụng sai sự thật",
          adminEmail: "admin@partuni.test",
          changedAt: "2026-12-06T01:11:00Z",
        },
      ],
    },
  ];
}

export const JOB_EXPIRED = "4d0818b5-24e0-5689-aff2-54a3da406f28";
export const JOB_OPEN = id(301);
export const JOB_CLOSED = id(302);
export const JOB_DRAFT = id(303);
export const JOB_HIDDEN = id(304);
export const JOB_OF_SUSPENDED = id(305);

const COMPANY = "DIGI-TEXX VIETNAM LTD.";

export function makeJobs(): MockJob[] {
  return [
    {
      id: JOB_EXPIRED,
      title: "Software Engineer Intern",
      companyName: COMPANY,
      ownerId: RECRUITER_ID,
      state: "PUBLISHED",
      visibility: "VISIBLE",
      deadline: "2026-11-30T16:59:00Z",
      baseAvailability: "EXPIRED",
    },
    {
      id: JOB_OPEN,
      title: "Nhân viên nhập liệu bán thời gian",
      companyName: COMPANY,
      ownerId: RECRUITER_ID,
      state: "PUBLISHED",
      visibility: "VISIBLE",
      deadline: "2026-12-31T16:59:00Z",
      baseAvailability: "OPEN",
    },
    {
      id: JOB_CLOSED,
      title: "QA Tester Intern",
      companyName: COMPANY,
      ownerId: RECRUITER_ID,
      state: "CLOSED",
      visibility: "VISIBLE",
      deadline: "2026-12-20T16:59:00Z",
      baseAvailability: "CLOSED",
    },
    {
      id: JOB_DRAFT,
      title: "Marketing Intern (nháp)",
      companyName: COMPANY,
      ownerId: RECRUITER_ID,
      state: "DRAFT",
      visibility: "VISIBLE",
      deadline: null,
      baseAvailability: "UNAVAILABLE",
    },
    {
      id: JOB_HIDDEN,
      title: "Customer Support Part-time",
      companyName: COMPANY,
      ownerId: RECRUITER_ID,
      state: "PUBLISHED",
      visibility: "HIDDEN",
      deadline: "2026-12-31T16:59:00Z",
      baseAvailability: "UNAVAILABLE",
    },
    {
      id: JOB_OF_SUSPENDED,
      title: "Phục vụ quán cà phê",
      companyName: "Quán Cà Phê Mộc",
      ownerId: SUSPENDED_RECRUITER_ID,
      state: "PUBLISHED",
      visibility: "VISIBLE",
      deadline: "2026-12-31T16:59:00Z",
      baseAvailability: "OPEN",
    },
  ];
}

export function makeProfiles(): Record<string, StudentProfileInput> {
  return {
    [STUDENT_ID]: {
      fullName: "Trần Thị Lan",
      contactEmail: "student@partuni.test",
      phone: "0901234567",
      education: "HCMUS, Information Technology, year 3",
      skills: "Java, SQL, English B2",
      experience: "Teaching assistant for Programming 101, 6 months",
      availability: "Evenings and weekends",
      portfolioLinks: [{ label: "GitHub", url: "https://github.com/tran-thi-lan" }],
    },
    [STUDENT2_ID]: {
      fullName: "Nguyễn Minh Khoa",
      contactEmail: "student2@partuni.test",
      phone: null,
      education: "HCMUS, Information Technology, year 2",
      skills: "React, TypeScript",
      experience: null,
      availability: "Weekends",
      portfolioLinks: [{ label: "Portfolio", url: "https://khoa.example.com" }],
    },
  };
}

const LAN: SubmittedProfile = {
  fullName: "Trần Thị Lan",
  contactEmail: "student@partuni.test",
  phone: "0901234567",
  education: "HCMUS, Information Technology, year 3",
  skills: "Java, SQL, English B2",
  experience: "Teaching assistant for Programming 101, 6 months",
  availability: "Evenings and weekends",
};
const LAN_LINKS: PortfolioLink[] = [{ label: "GitHub", url: "https://github.com/tran-thi-lan" }];
const KHOA: SubmittedProfile = {
  fullName: "Nguyễn Minh Khoa",
  contactEmail: "student2@partuni.test",
  phone: null,
  education: "HCMUS, Information Technology, year 2",
  skills: "React, TypeScript",
  experience: null,
  availability: "Weekends",
};
const KHOA_LINKS: PortfolioLink[] = [{ label: "Portfolio", url: "https://khoa.example.com" }];

const LAN_CV = {
  cvVersionId: "1295dec6-7239-5d2a-be15-bef14152defc",
  cvDisplayName: "CV - Trần Thị Lan",
  cvOriginalFilename: "CV-Tran-Thi-Lan.pdf",
  cvSizeBytes: 123456,
};
const KHOA_CV = {
  cvVersionId: id(401),
  cvDisplayName: "CV - Nguyễn Minh Khoa",
  cvOriginalFilename: "CV-Tran-Thi-Lan.pdf",
  cvSizeBytes: 123456,
};

function pending(at: string): StatusHistoryEntry[] {
  return [{ status: "PENDING", changedAt: at, message: null }];
}

export const APP_PENDING = "92caee99-8cf0-51e7-b234-912c931312a7";
export const APP_ACCEPTED = id(501);
export const APP_REJECTED = id(502);

export function makeApplications(): MockApplication[] {
  return [
    {
      applicationId: APP_PENDING,
      studentId: STUDENT_ID,
      jobId: JOB_EXPIRED,
      status: "PENDING",
      submittedAt: "2026-12-01T03:00:00Z",
      ...LAN_CV,
      coverNote: "I would love to join as an intern.",
      submittedProfile: LAN,
      portfolioLinks: LAN_LINKS,
      history: pending("2026-12-01T03:00:00Z"),
    },
    {
      applicationId: APP_ACCEPTED,
      studentId: STUDENT_ID,
      jobId: JOB_OPEN,
      status: "ACCEPTED",
      submittedAt: "2026-12-02T03:00:00Z",
      ...LAN_CV,
      coverNote: null,
      submittedProfile: LAN,
      portfolioLinks: LAN_LINKS,
      history: [
        ...pending("2026-12-02T03:00:00Z"),
        {
          status: "ACCEPTED",
          changedAt: "2026-12-03T04:00:00Z",
          message: "Welcome aboard! We will contact you about the start date.",
        },
      ],
    },
    {
      applicationId: APP_REJECTED,
      studentId: STUDENT_ID,
      jobId: JOB_CLOSED,
      status: "REJECTED",
      submittedAt: "2026-12-02T04:00:00Z",
      ...LAN_CV,
      coverNote: null,
      submittedProfile: LAN,
      portfolioLinks: LAN_LINKS,
      history: [
        ...pending("2026-12-02T04:00:00Z"),
        {
          status: "REJECTED",
          changedAt: "2026-12-04T03:00:00Z",
          message: "Thank you for applying. We chose another candidate.",
        },
      ],
    },
    {
      applicationId: id(503),
      studentId: STUDENT2_ID,
      jobId: JOB_EXPIRED,
      status: "PENDING",
      submittedAt: "2026-12-05T08:00:00Z",
      ...KHOA_CV,
      coverNote: null,
      submittedProfile: KHOA,
      portfolioLinks: KHOA_LINKS,
      history: pending("2026-12-05T08:00:00Z"),
    },
    {
      applicationId: id(504),
      studentId: STUDENT2_ID,
      jobId: JOB_OPEN,
      status: "PENDING",
      submittedAt: "2026-12-06T02:10:00Z",
      ...KHOA_CV,
      coverNote: "Available on weekends.",
      submittedProfile: KHOA,
      portfolioLinks: KHOA_LINKS,
      history: pending("2026-12-06T02:10:00Z"),
    },
    {
      applicationId: id(505),
      studentId: STUDENT_ID,
      jobId: JOB_HIDDEN,
      status: "PENDING",
      submittedAt: "2026-12-03T05:00:00Z",
      ...LAN_CV,
      coverNote: null,
      submittedProfile: LAN,
      portfolioLinks: LAN_LINKS,
      history: pending("2026-12-03T05:00:00Z"),
    },
    {
      applicationId: id(506),
      studentId: STUDENT_ID,
      jobId: JOB_OF_SUSPENDED,
      status: "PENDING",
      submittedAt: "2026-12-03T06:00:00Z",
      ...LAN_CV,
      coverNote: null,
      submittedProfile: LAN,
      portfolioLinks: LAN_LINKS,
      history: pending("2026-12-03T06:00:00Z"),
    },
  ];
}
