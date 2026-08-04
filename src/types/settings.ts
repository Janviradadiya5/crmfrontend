export interface TenantSettingsResponse {
  id: string;
  tenant_id: string;
  company_name: string | null;
  currency: string;
  timezone: string;
  tax_rate: number;
  lead_assignment_rules: Record<string, unknown> | null;
  smtp_config: Record<string, unknown> | null;
  branding: {
    primary_color?: string;
    logo_url?: string;
    company_name?: string;
  } | null;
  version: number;
  updated_at: string;
}

export interface TenantSettingsUpdate {
  company_name?: string;
  currency?: string;
  timezone?: string;
  tax_rate?: number;
  lead_assignment_rules?: Record<string, unknown>;
  smtp_config?: Record<string, unknown>;
  branding?: Record<string, unknown>;
}
