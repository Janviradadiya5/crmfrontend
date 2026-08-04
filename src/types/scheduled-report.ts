export interface ScheduledReportResponse {
  id: string;
  name: string;
  report_type: 'dashboard' | 'sales' | 'leads' | 'support' | 'finance';
  frequency: 'daily' | 'weekly' | 'monthly';
  recipients: string[];
  next_run_at: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface ScheduledReportCreate {
  name: string;
  report_type: 'dashboard' | 'sales' | 'leads' | 'support' | 'finance';
  frequency: 'daily' | 'weekly' | 'monthly';
  recipients: string[];
}
