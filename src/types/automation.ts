export interface AutomationRuleResponse {
  id: string;
  name: string;
  trigger_event: string;
  conditions: Record<string, unknown>;
  actions: Array<{
    type: string;
    [key: string]: unknown;
  }>;
  is_active: boolean;
  tenant_id: string;
  created_at: string;
  updated_at: string;
  version: number;
}

export interface AutomationRuleCreate {
  name: string;
  trigger_event: string;
  conditions: Record<string, unknown>;
  actions: Array<{
    type: string;
    [key: string]: unknown;
  }>;
  is_active?: boolean;
}

export type AutomationRuleUpdate = Partial<AutomationRuleCreate>;

export interface AutomationHistoryResponse {
  id: string;
  rule_id: string;
  trigger_event: string;
  trigger_payload: Record<string, unknown>;
  status: string;
  logs: string[];
  execution_time_ms: number;
  tenant_id: string;
  created_at: string;
  version: number;
}
