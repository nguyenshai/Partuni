import { EMPTY_FILTERS, toSearchParams } from "@/features/jobs/filterForm";

test("emptyForm_givesNoCriteria", () => {
  expect(toSearchParams("  ", EMPTY_FILTERS)).toEqual({ params: {}, chips: [], errors: {} });
});

test("minimumAboveMaximum_isAnError", () => {
  const { errors } = toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "10", salaryMax: "5" });
  expect(errors.salaryMax).toBe("Maximum must be greater than or equal to minimum");
});

test("skillsAreTrimmedAndBlanksDropped", () => {
  const { params, chips } = toSearchParams(" barista ", { ...EMPTY_FILTERS, city: " Hue ", skills: "Excel, , English" });
  expect(params).toEqual({ keyword: "barista", city: "Hue", skills: "Excel,English" });
  expect(chips).toEqual(["City: Hue", "Skills: Excel, English"]);
});
