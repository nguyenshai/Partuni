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
}

