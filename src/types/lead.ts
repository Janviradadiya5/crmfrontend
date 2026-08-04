export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';
export type LeadSource = 'Website' | 'Referral' | 'Ads' | 'Cold Call' | 'Other';
export type LostReason = 'Price' | 'Competitor' | 'No Budget' | 'Timing' | 'Lost Interest' | 'Other';

export interface LeadResponse {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  source: LeadSource | null;
  status: LeadStatus;
  score: number;
  owner_id: string | null;
  lost_reason: LostReason | null;
  status_changed_at: string | null;
  converted_to_customer_id: string | null;
  converted_at: string | null;
  tenant_id: string;
  version: number;
}

export interface LeadCreate {
  first_name: string;
  last_name?: string;
  email?: string;
  phone?: string;
  company_name?: string;
  source?: LeadSource;
  status?: LeadStatus;
  score?: number;
  owner_id?: string;
  lost_reason?: LostReason;
}

export type LeadUpdate = Partial<LeadCreate>;
