import api from './client';
import type { AutomationRuleResponse, AutomationRuleCreate, AutomationHistoryResponse } from '@/types/automation';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const automationsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<AutomationRuleResponse>>('/automations/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<AutomationRuleResponse>>(`/automations/${id}`)
      .then((r) => r.data.data),

  create: (data: AutomationRuleCreate) =>
    api.post<ApiResponse<AutomationRuleResponse>>('/automations/', data)
      .then((r) => r.data.data),

  update: (id: string, data: Partial<AutomationRuleCreate>, expectedVersion: number) =>
    api.put<ApiResponse<AutomationRuleResponse>>(`/automations/${id}`, { ...data, expected_version: expectedVersion })
      .then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/automations/${id}`),

  getHistory: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<AutomationHistoryResponse>>('/automations/history/', { params })
      .then((r) => r.data),

  getDeadLetterQueue: () =>
    api.get('/automations/dlq'),

  // TODO: Add retry endpoint when backend implements it
  // retryDeadLetter: (id: string) =>
  //   api.post(`/automations/dlq/${id}/retry`),
};
