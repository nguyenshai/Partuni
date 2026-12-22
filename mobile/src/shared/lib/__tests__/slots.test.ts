import { DAYS, PERIODS, formatSlots, parseSlot, sortSlots, toSlot, toggleSlot } from "@/shared/lib/slots";

test("toSlot_joinsDayAndPeriod", () => expect(toSlot("SAT", "MORNING")).toBe("SAT_MORNING"));

test("parseSlot_roundTripsEveryDayAndPeriod", () => {
  for (const day of DAYS) {
    for (const period of PERIODS) {
      expect(parseSlot(toSlot(day, period))).toEqual({ day, period });
    }
  }
});

test("parseSlot_unknownValue_isNull", () => {
  for (const bad of ["XXX", "SAT_NIGHT", "sat_morning", "SAT", "SAT_MORNING_X", ""]) {
    expect(parseSlot(bad)).toBeNull();
  }
});

test("sortSlots_mondayFirstThenMorningToEvening_andDropsUnknownAndDuplicates", () => {
  expect(sortSlots(["SUN_MORNING", "SAT_EVENING", "MON_EVENING", "SAT_MORNING", "SUN_MORNING", "XXX"])).toEqual([
    "MON_EVENING",
    "SAT_MORNING",
    "SAT_EVENING",
    "SUN_MORNING",
  ]);
});

test("toggleSlot_addsAMissingSlot_removesAPresentOne_andKeepsOrder", () => {
  expect(toggleSlot(["SUN_MORNING"], "MON_EVENING")).toEqual(["MON_EVENING", "SUN_MORNING"]);
  expect(toggleSlot(["MON_EVENING", "SUN_MORNING"], "MON_EVENING")).toEqual(["SUN_MORNING"]);
});

test("formatSlots_readsAsDayAndPeriod", () => {
  expect(formatSlots(["SUN_MORNING", "SAT_AFTERNOON"])).toBe("Sat afternoon, Sun morning");
  expect(formatSlots([])).toBe("");
});
