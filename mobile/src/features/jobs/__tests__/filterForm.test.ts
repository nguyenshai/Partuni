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

test("monthlyIsTheDefaultAndIsNotSent", () => {
  const { params, chips } = toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "4000000" });
  expect(params).toEqual({ salaryMin: 4000000 });
  expect(chips).toEqual(["From 4.000.000 VND"]);
});

test("hourlyPayIsSentWithASalaryBound", () => {
  const { params, chips } = toSearchParams("", { ...EMPTY_FILTERS, salaryMin: "30000", payPeriod: "HOUR" });
  expect(params).toEqual({ salaryMin: 30000, payPeriod: "HOUR" });
  expect(chips).toEqual(["From 30.000 VND/hour"]);
});

test("payPeriodWithoutASalaryBoundIsNotSent", () => {
  expect(toSearchParams("", { ...EMPTY_FILTERS, payPeriod: "HOUR" })).toEqual({ params: {}, chips: [], errors: {} });
});

test("slotsAreSentSortedAndJoinedWithCommas", () => {
  const { params, chips } = toSearchParams("", { ...EMPTY_FILTERS, slots: ["SUN_MORNING", "SAT_MORNING"] });
  expect(params).toEqual({ slots: "SAT_MORNING,SUN_MORNING" });
  expect(chips).toEqual(["Times: 2 selected"]);
});

test("noSlotsSelected_sendsNoSlotsParam", () => {
  expect(toSearchParams("", { ...EMPTY_FILTERS, slots: [] }).params).toEqual({});
});
