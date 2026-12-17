import { request } from "@/shared/api/client";
import type { CompanyRequest, CompanyResponse } from "@/features/company/types";

/** GET /recruiter/company (UC11). All fields null and complete=false before the first save. */
export function getCompany(): Promise<CompanyResponse> {
  return request<CompanyResponse>("/recruiter/company");
}

/** PUT /recruiter/company → 200 saved profile. 400 with fields. */
export function saveCompany(body: CompanyRequest): Promise<CompanyResponse> {
  return request<CompanyResponse>("/recruiter/company", { method: "PUT", body });
}
