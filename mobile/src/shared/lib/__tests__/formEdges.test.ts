import { registerProblems, signInProblems } from "@/features/auth/validation";
import { toSearchParams, EMPTY_FILTERS } from "@/features/jobs/filterForm";
import { buildInput, deadlineToSend, EMPTY, publishProblems, toForm } from "@/features/postings/jobForm";
import { deadlineToInput, formatDate, formatDateTime, formatSize, salaryUnit } from "@/shared/lib/format";
import { isValidDate, passwordProblem } from "@/shared/lib/validation";

test("missing and invalid dates and sizes", () => {
  expect(formatDateTime(null)).toBe("—");
  expect(formatDate("nonsense")).toBe("—");
  expect(deadlineToInput(undefined)).toBe("");
  expect([formatSize(10), formatSize(2048), formatSize(3 * 1024 * 1024)]).toEqual(["10 B", "2 KB", "3.0 MB"]);
  expect(salaryUnit("HOUR")).toBe("VND/hour");
  expect(isValidDate("2026-02-30")).toBe(false);
  expect(passwordProblem("short")).toContain("8 to 72");
});

test("auth validation messages", () => {
  expect(signInProblems("bad", "")).toEqual({ email: "Invalid email", password: "Password is required" });
  expect(registerProblems({ fullName: "A", email: "bad", password: "password1", role: "STUDENT" })).toEqual({ email: "Invalid email" });
});

test("filter errors and hourly chips", () => {
  expect(toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "x", salaryMax: "y" }).errors).toHaveProperty("salaryMax");
  expect(toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "5", salaryMax: "1" }).errors.salaryMax).toContain("greater");
  expect(toSearchParams("", { ...EMPTY_FILTERS, salaryMax: "50000", payPeriod: "HOUR" }).params.payPeriod).toBe("HOUR");
});

test("job form errors, empty job and unchanged deadline", () => {
  expect(buildInput({ ...EMPTY, deadline: "soon", salaryMin: "a", salaryMax: "b" }, null).input).toBeNull();
  expect(buildInput({ ...EMPTY, salaryMin: "5", salaryMax: "1" }, null).errors.salaryMin).toContain("exceed");
  const job = { title: null, skills: [], deadline: "2026-12-31T10:00:00Z", salaryMin: 1, salaryMax: null } as never;
  expect(toForm(job)).toMatchObject({ title: "", salaryMin: "1", salaryMax: "", payPeriod: "MONTH", slots: [] });
  expect(deadlineToSend("2026-12-31", job)).toBe("2026-12-31T10:00:00Z");
  expect(deadlineToSend("", job)).toBeNull();
  expect(Object.keys(publishProblems(EMPTY, new Date()))).toContain("deadline");
});
