import { hideError, HIDE_CATEGORIES, noteError, restoreError } from "@/features/admin/moderation";

test("hideError_needsACategory", () => {
  expect(hideError(null)).toBe("Choose a reason category");
  expect(hideError("FRAUD")).toBeNull();
});

test("restoreError_blankReasonIsRefused", () => {
  expect(restoreError("   ")).toBe("Give a reason for restoring this job");
  expect(restoreError(" Checked ")).toBeNull();
});

test("hideCategories_matchTheServer", () => {
  expect(HIDE_CATEGORIES.map((c) => c.value)).toEqual(["MISLEADING", "PROHIBITED", "FRAUD"]);
});

test("noteError_aDecisionNeedsANote", () => {
  expect(noteError(" ")).toBe("Write a short review note");
  expect(noteError("Matches the registry")).toBeNull();
});
