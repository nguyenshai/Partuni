import { isValidPhone, MAX_REASON, normalizePhone, parseMoney, parseSkills } from "@/shared/lib/validation";
test("isValidPhone_vnFormats_true", () => {
  expect(isValidPhone("090 123 4567")).toBe(true);
  expect(isValidPhone("+84901234567")).toBe(true);
});
test("isValidPhone_eightDigits_false", () => expect(isValidPhone("09012345")).toBe(false));
test("normalizePhone_strips", () => expect(normalizePhone("(090) 123-45.67")).toBe("0901234567"));
test("parseMoney_decimal_NaN", () => expect(parseMoney("1.5")).toBeNaN());
test("parseMoney_groups", () => expect(parseMoney("1.500.000")).toBe(1500000));
test("parseSkills_dedupIgnoreCase", () => expect(parseSkills("React, sql , react")).toEqual(["React", "sql"]));
test("MAX_REASON_is500", () => expect(MAX_REASON).toBe(500));
