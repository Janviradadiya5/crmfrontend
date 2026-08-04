export interface ContactResponse {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  job_title: string | null;
  company_id: string | null;
  is_primary: boolean;
  tenant_id: string;
  version: number;
}

export interface ContactCreate {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  job_title?: string;
  company_id?: string;
  is_primary?: boolean;
}

export type ContactUpdate = Partial<ContactCreate>;
