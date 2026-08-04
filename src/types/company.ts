export interface CompanyResponse {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  email: string | null;
  phone: string | null;
  address: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  } | null;
  annual_revenue: number | null;
  owner_id: string | null;
  primary_contact_id: string | null;
  tenant_id: string;
  version: number;
}

export interface CompanyCreate {
  name: string;
  industry?: string;
  website?: string;
  email?: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    zip?: string;
    country?: string;
  };
  annual_revenue?: number;
  owner_id?: string;
  primary_contact_id?: string;
}

export type CompanyUpdate = Partial<CompanyCreate>;
