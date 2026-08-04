import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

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

export interface ScheduledReportUpdate {
  name?: string;
  report_type?: 'dashboard' | 'sales' | 'leads' | 'support' | 'finance';
  frequency?: 'daily' | 'weekly' | 'monthly';
  recipients?: string[];
  is_active?: boolean;
}

export const scheduledReportsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<ScheduledReportResponse>>('/scheduled-reports/', { params })
      .then((r) => r.data),

  create: (data: ScheduledReportCreate) =>
    api.post<ApiResponse<ScheduledReportResponse>>('/scheduled-reports/', data)
      .then((r) => r.data.data),

  get: (id: string) =>
    api.get<ApiResponse<ScheduledReportResponse>>(`/scheduled-reports/${id}`)
      .then((r) => r.data.data),

  update: (id: string, data: Partial<ScheduledReportCreate>, expectedVersion: number) =>
    api.put<ApiResponse<ScheduledReportResponse>>(`/scheduled-reports/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/scheduled-reports/${id}`),
};
