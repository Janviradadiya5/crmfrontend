export type DealStage = 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';
export type DealLostReason = 'Price' | 'Competitor' | 'No Budget' | 'Timing' | 'Lost Interest' | 'Other';

export interface DealResponse {
  id: string;
  name: string;
  amount: number;
  stage: DealStage;
  probability: number;
  expected_close_date: string | null;
  actual_close_date: string | null;
  customer_id: string | null;
  company_id: string | null;
  owner_id: string;
  lost_reason: DealLostReason | null;
  stage_changed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  tenant_id: string;
  version: number;
}

export interface DealCreate {
  name: string;
  amount?: number;
  stage?: DealStage;
  probability?: number;
  expected_close_date?: string;
  customer_id?: string;
  company_id?: string;
  owner_id?: string;
  lost_reason?: DealLostReason;
}

export type DealUpdate = Partial<DealCreate> & { actual_close_date?: string };
