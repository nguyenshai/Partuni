import { buildInput, EMPTY, publishProblems, type Form } from "@/features/postings/jobForm";

const complete: Form = {
  title: "Event helper",
  description: "Help at events",
  requirements: "",
  skills: "Excel, English",
  city: "Ho Chi Minh City",
  employmentType: "PART_TIME",
  workArrangement: "ON_SITE",
  schedule: "Weekends",
  deadline: "2026-12-20",
  salaryMin: "",
  salaryMax: "",
};

const now = new Date("2026-12-10T10:00:00Z");

describe("jobForm", () => {
  it("emptyForm_allRequiredReported", () => {
    const problems = publishProblems(EMPTY, now);
    expect(Object.keys(problems).sort()).toEqual(
      ["city", "deadline", "description", "employmentType", "schedule", "skills", "title", "workArrangement"].sort(),
    );
    expect(problems.skills).toBe("Add at least one skill");
    expect(problems.deadline).toBe("Choose a future date");
  });

  it("deadlineToday_beforeCutoff_ok", () => {
    expect(publishProblems({ ...complete, deadline: "2026-12-10" }, now).deadline).toBeUndefined();
  });

  it("deadlinePast_error", () => {
    expect(publishProblems({ ...complete, deadline: "2026-12-09" }, now).deadline).toBe("Choose a future date");
  });

  it("buildInput_minGreaterThanMax_error", () => {
    const { input, errors } = buildInput({ ...complete, salaryMin: "5000000", salaryMax: "1000000" }, null);
    expect(input).toBeNull();
    expect(errors.salaryMin).toBe("Minimum salary must not exceed maximum salary");
  });

  it("complete_noProblems", () => {
    expect(publishProblems(complete, now)).toEqual({});
  });
});
