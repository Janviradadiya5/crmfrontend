import api from './client';
import type { DashboardKPIs, SalesTrendItem, LeadSourceItem, SupportMetricItem, FinanceReport } from '@/types/reports';
import type { ApiResponse } from '@/types/api';

export const reportsApi = {
  dashboard: (params: { start_date?: string; end_date?: string } = {}) =>
    api.get<ApiResponse<DashboardKPIs>>('/reports/dashboard', { params })
      .then((r) => r.data.data),

  sales: (params: { start_date?: string; end_date?: string } = {}) =>
    api.get<ApiResponse<{ trends: SalesTrendItem[] }>>('/reports/sales', { params })
      .then((r) => r.data.data),

  leads: (params: { start_date?: string; end_date?: string } = {}) =>
    api.get<ApiResponse<{ sources: LeadSourceItem[] }>>('/reports/leads', { params })
      .then((r) => r.data.data),

  support: (params: { start_date?: string; end_date?: string } = {}) =>
    api.get<ApiResponse<{ metrics: SupportMetricItem[] }>>('/reports/support', { params })
      .then((r) => r.data.data),

  finance: (params: { start_date?: string; end_date?: string }) =>
    api.get<ApiResponse<FinanceReport>>('/reports/finance', { params })
      .then((r) => r.data.data),

  refresh: () =>
    api.post('/reports/refresh'),

  export: (endpoint: string, params: any = {}) =>
    api.get(endpoint, { params, responseType: 'blob' })
      .then((r) => r.data),
};
