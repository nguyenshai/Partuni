// Company
export interface CompanyRequest {
  name: string;
  description: string;
  city: string;
  contactEmail: string;
  website: string | null;
  phone: string | null;
  industry: string | null;
}

export interface CompanyResponse {
  name: string | null;
  description: string | null;
  city: string | null;
  contactEmail: string | null;
  website: string | null;
  phone: string | null;
  industry: string | null;
  complete: boolean;
  /** UC19: status of the newest verification request; null if none was made (older servers omit it). */
  verificationStatus?: VerificationStatus | null;
  /** The reviewer's note while the request is REJECTED. */
  verificationNote?: string | null;
}


export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface VerificationInput {
  businessName: string;
  businessReference: string;
}

export interface VerificationResponse {
  id: string;
  status: VerificationStatus;
  businessName: string;
  businessReference: string;
  submittedAt: string;
}
