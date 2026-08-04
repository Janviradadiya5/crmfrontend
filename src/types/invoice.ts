export type InvoiceStatus = 'Draft' | 'Sent' | 'Partial' | 'Paid' | 'Overdue' | 'Cancelled';

export interface LineItemResponse {
  id: string;
  product_service_id: string | null;
  item_name_snapshot: string;
  quantity: number;
  unit_price_snapshot: number;
  tax_rate_snapshot: number;
  line_total: number;
}

export interface LineItemInput {
  product_service_id?: string;
  item_name?: string;
  quantity: number;
  unit_price: number;
  tax_rate?: number;
}

export interface PaymentResponse {
  id: string;
  invoice_id: string;
  amount: number;
  payment_date: string;
  payment_method: string;
  transaction_id: string | null;
  notes: string | null;
}

export interface InvoiceResponse {
  id: string;
  invoice_number: string;
  customer_id: string;
  quotation_id: string | null;
  deal_id: string | null;
  status: InvoiceStatus;
  subtotal: number;
  discount_amount: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  due_date: string | null;
  recurrence_rule: string | null;
  next_invoice_date: string | null;
  pdf_path: string | null;
  tenant_id: string;
  version: number;
  created_at: string | null;
  updated_at: string | null;
  line_items: LineItemResponse[];
  payments: PaymentResponse[];
}

export interface InvoiceCreate {
  customer_id: string;
  quotation_id?: string;
  deal_id?: string;
  due_date: string;
  discount_amount?: number;
  line_items?: LineItemInput[];
  recurrence_rule?: 'monthly' | 'quarterly' | 'yearly';
}

export interface PaymentCreate {
  amount: number;
  payment_method: string;
  payment_date?: string;
  transaction_id?: string;
  notes?: string;
  expected_version: number;
}
