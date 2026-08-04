import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface ImportJobResponse {
  id: string;
  module: string;
  file_name: string;
  status: 'Pending' | 'Processing' | 'Completed' | 'Partial' | 'Failed';
  total_rows: number;
  processed_rows: number;
  successful_rows: number;
  failed_rows: number;
  error_log: Array<{
    row?: number;
    row_number?: number;
    field?: string;
    value?: string;
    error?: string;
    error_message?: string;
  }>;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateImportJobRequest {
  module: 'leads' | 'customers' | 'companies' | 'products';
  file_name: string;
  storage_path: string;
  field_mapping: Record<string, string>;
  duplicate_strategy: 'skip' | 'update';
}

export const importsApi = {
  getPresignedUpload: (filename: string, contentType: string) =>
    api.post<ApiResponse<{ upload_url: string; object_name: string }>>('/imports/presigned-upload', null, {
      params: { filename, content_type: contentType },
    }).then((r) => r.data.data),
  // ── Import ───────────────────────────────────────────────────────────────
  createJob: (data: CreateImportJobRequest) =>
    api.post<ApiResponse<ImportJobResponse>>('/imports/job', data)
      .then((r) => r.data.data),

  listJobs: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<ImportJobResponse>>('/imports/job', { params })
      .then((r) => r.data),

  getJob: (id: string) =>
    api.get<ApiResponse<ImportJobResponse>>(`/imports/job/${id}`)
      .then((r) => r.data.data),

  // Download failed rows as CSV — returns a blob URL
  getFailedRowsCsvUrl: (id: string): string =>
    `${api.defaults.baseURL}/imports/job/${id}/failed-rows.csv`,

  // ── Export ───────────────────────────────────────────────────────────────
  exportLeads: () =>
    api.get('/imports/export/leads', { responseType: 'blob' }),

  exportCustomers: () =>
    api.get('/imports/export/customers', { responseType: 'blob' }),

  exportCompanies: () =>
    api.get('/imports/export/companies', { responseType: 'blob' }),

  exportDeals: () =>
    api.get('/imports/export/deals', { responseType: 'blob' }),

  // ── Bulk Actions ─────────────────────────────────────────────────────────
  bulkAction: (
    module: string,
    action: 'delete' | 'assign',
    ids: string[],
    targetId?: string
  ) =>
    api.post(`/imports/bulk-actions/${module}`, { action, ids, target_id: targetId }),
};
