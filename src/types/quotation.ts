export interface LineItemInput {
  product_service_id?: string;
  item_name?: string;
  quantity: number;
  unit_price: number;
  tax_rate?: number;
}

export interface LineItemResponse {
  id: string;
  product_service_id: string | null;
  item_name_snapshot: string;
  quantity: number;
  unit_price_snapshot: number;
  tax_rate_snapshot: number;
  line_total: number;
}

export interface QuotationResponse {
  id: string;
  quotation_number: string;
  customer_id: string;
  deal_id: string | null;
  total_amount: number;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired';
  valid_until: string | null;
  notes: string | null;
  line_items: LineItemResponse[];
  created_at: string;
  updated_at: string;
  tenant_id: string;
  version: number;
  currency?: string;
}

export interface QuotationCreate {
  customer_id: string;
  deal_id?: string;
  valid_until?: string;
  discount_amount?: number;
  line_items: LineItemInput[];
}
