import { request } from "@/shared/api/client";
import type { CompanyRequest, CompanyResponse, VerificationInput, VerificationResponse } from "@/features/company/types";

/** GET /recruiter/company (UC11). All fields null and complete=false before the first save. */
export function getCompany(): Promise<CompanyResponse> {
  return request<CompanyResponse>("/recruiter/company");
}

/** PUT /recruiter/company → 200 saved profile. 400 with fields. */
export function saveCompany(body: CompanyRequest): Promise<CompanyResponse> {
  return request<CompanyResponse>("/recruiter/company", { method: "PUT", body });
}

/**
 * POST /recruiter/company/verification (UC11 A2) → 201 with a PENDING request. 400 incomplete profile or blank
 * fields (`fields.company`, `fields.businessName`, `fields.businessReference`), 409 already pending or verified.
 */
export function requestVerification(body: VerificationInput): Promise<VerificationResponse> {
  return request<VerificationResponse>("/recruiter/company/verification", { method: "POST", body });
}
