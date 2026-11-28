import { isListedInExplore } from "../features/jobs/jobRules";
import { normalizeText } from "../lib/text";
import type { Job, JobSearchParams, JobSummary } from "../types/job";
import { ApiError } from "./errors";

/**
 * Fake job data used while the backend is not ready (EXPO_PUBLIC_USE_MOCK=true).
 * Dates are relative to "today", so the demo never runs out of open jobs.
 * Jobs 7 to 9 are on purpose NOT open, to test the "Apply disabled" rules.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Deadline at 23:59 Vietnam time (16:59 UTC), `days` from now. */
function deadlineIn(days: number): string {
  const d = new Date(Date.now() + days * DAY_MS);
  d.setUTCHours(16, 59, 59, 0);
  return d.toISOString();
}

function postedAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

const JOBS: Job[] = [
  {
    id: "1",
    title: "Software Engineer Intern - Backend",
    companyName: "ShopBack",
    companyIndustry: "Technology",
    city: "Ho Chi Minh City",
    employmentType: "INTERNSHIP",
    workArrangement: "ON_SITE",
    salary: null,
    deadline: deadlineIn(19),
    postedAt: postedAgo(1),
    skills: ["Python", "Java"],
    description:
      "Contribute to the software development lifecycle and build reliable, high-quality applications with the engineering team.",
    requirements: "Studying Computer Science or a related field. Basic knowledge of Java or Python and SQL.",
    schedule: "20 hours per week, flexible around classes.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  {
    id: "2",
    title: "Graphic Design Intern",
    companyName: "Color Me Sài Gòn",
    companyIndustry: "Design and Creative",
    city: "Ho Chi Minh City",
    employmentType: "INTERNSHIP",
    workArrangement: "ON_SITE",
    salary: "₫2M/month",
    deadline: deadlineIn(19),
    postedAt: postedAgo(2),
    skills: ["Photoshop", "Illustrator"],
    description: "Create social media visuals and print materials for events and campaigns.",
    requirements: "A portfolio of design work. Familiar with Photoshop and Illustrator.",
    schedule: "3 days per week, 4 hours per day.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  {
    id: "3",
    title: "Marketing Intern",
    companyName: "Code Crush Co. LTD",
    companyIndustry: "Marketing",
    city: "Ho Chi Minh City",
    employmentType: "INTERNSHIP",
    workArrangement: "HYBRID",
    salary: null,
    deadline: deadlineIn(20),
    postedAt: postedAgo(4),
    skills: ["Content", "Social media"],
    description: "Support campaign planning, write posts and report on results.",
    requirements: "Good written Vietnamese and English. Interested in digital marketing.",
    schedule: "Hybrid, 15 to 20 hours per week.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  {
    id: "4",
    title: "HR Intern",
    companyName: "Hakuhodo Group Vietnam",
    companyIndustry: "Advertising",
    city: "Ha Noi",
    employmentType: "INTERNSHIP",
    workArrangement: "ON_SITE",
    salary: null,
    deadline: deadlineIn(15),
    postedAt: postedAgo(6),
    skills: ["Communication", "Excel"],
    description: "Help with recruitment, onboarding documents and employee events.",
    requirements: "Organized and friendly. Basic Excel skills.",
    schedule: "Weekdays, at least 3 days per week.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  {
    id: "5",
    title: "Part-time Barista",
    companyName: "Sunrise Café",
    companyIndustry: "Food and Beverage",
    city: "Da Nang",
    employmentType: "PART_TIME",
    workArrangement: "ON_SITE",
    salary: "₫30K/hour",
    deadline: deadlineIn(10),
    postedAt: postedAgo(3),
    skills: ["Customer service"],
    description: "Prepare drinks and serve customers. Training is provided.",
    requirements: "Friendly, punctual, able to work evenings and weekends.",
    schedule: "Evenings and weekends, 12 to 20 hours per week.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  {
    id: "6",
    title: "Part-time Content Writer",
    companyName: "Campus Books",
    companyIndustry: "Publishing",
    city: "Ho Chi Minh City",
    employmentType: "PART_TIME",
    workArrangement: "REMOTE",
    salary: "₫4M/month",
    deadline: deadlineIn(25),
    postedAt: postedAgo(5),
    skills: ["Writing", "Research"],
    description: "Write short articles and book summaries for students.",
    requirements: "Strong writing in Vietnamese. Able to meet weekly deadlines.",
    schedule: "Remote, flexible hours, 2 articles per week.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  // ---- not open: used to test UC08 "Apply is disabled" ----
  {
    id: "7",
    title: "Software Engineering Intern - QA",
    companyName: "ShopBack",
    companyIndustry: "Technology",
    city: "Ho Chi Minh City",
    employmentType: "INTERNSHIP",
    workArrangement: "ON_SITE",
    salary: null,
    deadline: deadlineIn(-10),
    postedAt: postedAgo(30),
    skills: ["Testing"],
    description: "Test mobile and web features before release.",
    requirements: "Attention to detail.",
    schedule: "20 hours per week.",
    state: "PUBLISHED",
    visibility: "VISIBLE",
  },
  {
    id: "8",
    title: "Business Development Intern",
    companyName: "Holistics",
    companyIndustry: "Technology",
    city: "Ho Chi Minh City",
    employmentType: "INTERNSHIP",
    workArrangement: "ON_SITE",
    salary: null,
    deadline: deadlineIn(12),
    postedAt: postedAgo(8),
    skills: ["Research"],
    description: "Research prospects and support the sales team.",
    requirements: "Good communication.",
    schedule: "Flexible.",
    state: "CLOSED",
    visibility: "VISIBLE",
  },
  {
    id: "9",
    title: "Event Assistant (hidden for review)",
    companyName: "Demo Studio",
    companyIndustry: "Events",
    city: "Ho Chi Minh City",
    employmentType: "PART_TIME",
    workArrangement: "ON_SITE",
    salary: null,
    deadline: deadlineIn(12),
    postedAt: postedAgo(9),
    skills: [],
    description: "Hidden by a moderator.",
    requirements: "None.",
    schedule: "Weekends.",
    state: "PUBLISHED",
    visibility: "HIDDEN",
  },
];

const delay = (ms = 400) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function toSummary(job: Job): JobSummary {
  return {
    id: job.id,
    title: job.title,
    companyName: job.companyName,
    city: job.city,
    employmentType: job.employmentType,
    workArrangement: job.workArrangement,
    salary: job.salary,
    deadline: job.deadline,
    postedAt: job.postedAt,
    skills: job.skills,
  };
}

/** UC06 + UC07: open jobs matching the keyword and filters, newest first. */
export async function mockSearchJobs(params: JobSearchParams): Promise<JobSummary[]> {
  await delay();
  const now = new Date();
  const keyword = normalizeText(params.keyword.trim());

  return JOBS.filter((job) => isListedInExplore(job, now))
    .filter((job) => keyword === "" || normalizeText(`${job.title} ${job.companyName} ${job.description}`).includes(keyword))
    .filter((job) => params.city === null || job.city === params.city)
    .filter((job) => params.employmentType === null || job.employmentType === params.employmentType)
    .filter((job) => params.workArrangement === null || job.workArrangement === params.workArrangement)
    .sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime())
    .map(toSummary);
}

/** UC08: any job can be viewed, even closed, hidden or expired ones. */
export async function mockGetJob(id: string): Promise<Job> {
  await delay();
  const job = JOBS.find((j) => j.id === id);
  if (!job) throw new ApiError("notFound", 404);
  return job;
}