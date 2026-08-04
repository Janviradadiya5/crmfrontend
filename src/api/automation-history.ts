import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface AutomationHistoryResponse {
  id: string;
  rule_id: string;
  rule_name: string;
  status: 'success' | 'failed' | 'running';
  triggered_by: string;
  started_at: string;
  completed_at: string | null;
  error_message: string | null;
  execution_time_ms: number | null;
}

export const automationHistoryApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<AutomationHistoryResponse>>('/automations/history/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<AutomationHistoryResponse>>(`/automations/history/${id}`)
      .then((r) => r.data.data),
};
