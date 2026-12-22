import type { VerificationStatus } from "@/features/company/types";

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  PENDING: "Verification pending",
  VERIFIED: "Verified",
  REJECTED: "Verification rejected",
};

/** Field messages for the request form; an empty object means it can be sent. */
export function verificationErrors(businessName: string, businessReference: string): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!businessName.trim()) errors.businessName = "Registered business name is required";
  if (!businessReference.trim()) errors.businessReference = "Business registration number is required";
  return errors;
}

/** A request can be made once the profile is complete and no request is waiting or approved. */
export function canRequestVerification(complete: boolean, status: VerificationStatus | null | undefined): boolean {
  return complete && (status == null || status === "REJECTED");
}
