export interface AddressSchema {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

export interface CustomerTagResponse {
  id: string;
  name: string;
  color: string | null;
}

export interface CustomerResponse {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company_id: string | null;
  job_title: string | null;
  address: AddressSchema | null;
  owner_id: string | null;
  status: 'Active' | 'Inactive';
  tags: CustomerTagResponse[];
  tenant_id: string;
  version: number;
}

export interface CustomerCreate {
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  company_id?: string;
  job_title?: string;
  address?: AddressSchema;
  owner_id?: string;
  status?: 'Active' | 'Inactive';
}

export type CustomerUpdate = Partial<CustomerCreate>;
