import type { EmploymentType, PayPeriod, WorkArrangement } from "@/shared/types/api";
import type { Job, JobInput } from "@/features/postings/types";
import { deadlineToInput, inputToDeadline } from "@/shared/lib/format";
import { sortSlots } from "@/shared/lib/slots";
import { blankToNull, isValidDate, parseMoney, parseSkills } from "@/shared/lib/validation";

export type Form = {
  title: string;
  description: string;
  requirements: string;
  skills: string;
  city: string;
  employmentType: EmploymentType | null;
  workArrangement: WorkArrangement | null;
  schedule: string;
  deadline: string;
  salaryMin: string;
  salaryMax: string;
  payPeriod: PayPeriod;
  slots: string[];
};

export const EMPTY: Form = {
  title: "",
  description: "",
  requirements: "",
  skills: "",
  city: "",
  employmentType: null,
  workArrangement: null,
  schedule: "",
  deadline: "",
  salaryMin: "",
  salaryMax: "",
  payPeriod: "MONTH",
  slots: [],
};

export function toForm(job: Job): Form {
  return {
    title: job.title ?? "",
    description: job.description ?? "",
    requirements: job.requirements ?? "",
    skills: job.skills.join(", "),
    city: job.city ?? "",
    employmentType: job.employmentType,
    workArrangement: job.workArrangement,
    schedule: job.schedule ?? "",
    deadline: deadlineToInput(job.deadline),
    salaryMin: job.salaryMin != null ? String(job.salaryMin) : "",
    salaryMax: job.salaryMax != null ? String(job.salaryMax) : "",
    payPeriod: job.payPeriod ?? "MONTH",
    slots: job.slots ?? [],
  };
}

/**
 * Server deadline to send. If the date field still shows the saved job's date, the original
 * deadline is kept exactly (it may not be 23:59); only a changed date becomes 23:59 VN time.
 */
export function deadlineToSend(date: string, original: Job | null): string | null {
  if (!date) return null;
  if (original?.deadline && deadlineToInput(original.deadline) === date) return original.deadline;
  return inputToDeadline(date);
}

/** Checks formats (not the publish rules, which the server checks) and builds the JobInput. */
export function buildInput(form: Form, original: Job | null): { input: JobInput | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const deadline = form.deadline.trim();
  if (deadline && !isValidDate(deadline)) errors.deadline = "Use the format YYYY-MM-DD";
  const min = parseMoney(form.salaryMin);
  const max = parseMoney(form.salaryMax);
  if (min !== undefined && Number.isNaN(min)) errors.salaryMin = "Enter a whole number of VND";
  if (max !== undefined && Number.isNaN(max)) errors.salaryMax = "Enter a whole number of VND";
  if (min !== undefined && max !== undefined && !Number.isNaN(min) && !Number.isNaN(max) && min > max) {
    errors.salaryMin = "Minimum salary must not exceed maximum salary";
  }
  if (Object.keys(errors).length > 0) return { input: null, errors };
  return {
    errors,
    input: {
      title: blankToNull(form.title),
      description: blankToNull(form.description),
      requirements: blankToNull(form.requirements),
      skills: parseSkills(form.skills),
      city: blankToNull(form.city),
      employmentType: form.employmentType,
      workArrangement: form.workArrangement,
      schedule: blankToNull(form.schedule),
      deadline: deadlineToSend(deadline, original),
      salaryMin: min ?? null,
      salaryMax: max ?? null,
      payPeriod: form.payPeriod,
      slots: sortSlots(form.slots),
    },
  };
}

const REQUIRED = "Required to publish";

/**
 * Publish rules checked before any request (B004): one message per missing required field.
 * The company is not checked here; the server does that.
 */
export function publishProblems(form: Form, now: Date): Record<string, string> {
  const problems: Record<string, string> = {};
  if (!form.title.trim()) problems.title = REQUIRED;
  if (!form.description.trim()) problems.description = REQUIRED;
  if (parseSkills(form.skills).length === 0) problems.skills = "Add at least one skill";
  if (!form.city.trim()) problems.city = REQUIRED;
  if (!form.employmentType) problems.employmentType = REQUIRED;
  if (!form.workArrangement) problems.workArrangement = REQUIRED;
  if (!form.schedule.trim()) problems.schedule = REQUIRED;
  const date = form.deadline.trim();
  if (!isValidDate(date) || Date.parse(inputToDeadline(date)) <= now.getTime()) {
    problems.deadline = "Choose a future date";
  }
  return problems;
}
