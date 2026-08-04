export interface ActivityItem {
  id: string;
  type: string;
  description: string;
  related_to_type: string;
  related_to_id: string;
  performed_by: string;
  created_at: string;
}

export interface DashboardKPIs {
  tenant_id: string;
  total_leads: number;
  total_customers: number;
  total_companies: number;
  open_deals: number;
  total_revenue: number;
  open_tickets: number;
  upcoming_tasks: number;
  recent_activities: ActivityItem[];
}

export interface SalesTrendItem {
  month: string;
  revenue: number;
  closed_deals: number;
}

export interface LeadSourceItem {
  source: string;
  count: number;
  conversion_rate: number;
}

export interface SupportMetricItem {
  status: string;
  count: number;
  avg_resolution_time_minutes: number | null;
}

export interface InvoiceStatusSummaryItem {
  status: string;
  count: number;
  total_amount: number;
}

export interface FinanceReport {
  tenant_id: string;
  start_date: string | null;
  end_date: string | null;
  total_invoiced: number;
  total_collected: number;
  outstanding_balance: number;
  overdue_count: number;
  overdue_amount: number;
  invoice_summary: InvoiceStatusSummaryItem[];
}
