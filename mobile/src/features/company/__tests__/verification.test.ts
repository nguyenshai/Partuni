import { canRequestVerification, verificationErrors } from "@/features/company/verification";

test("verificationErrors_blankFieldsAreReported", () => {
  expect(verificationErrors("  ", "")).toEqual({
    businessName: "Registered business name is required",
    businessReference: "Business registration number is required",
  });
  expect(verificationErrors("Bakery Co. Ltd", "0312345678")).toEqual({});
});

test("canRequestVerification_onlyForACompleteProfileWithoutAWaitingOrApprovedRequest", () => {
  expect(canRequestVerification(false, null)).toBe(false);
  expect(canRequestVerification(true, null)).toBe(true);
  expect(canRequestVerification(true, undefined)).toBe(true);
  expect(canRequestVerification(true, "REJECTED")).toBe(true);
  expect(canRequestVerification(true, "PENDING")).toBe(false);
  expect(canRequestVerification(true, "VERIFIED")).toBe(false);
});
