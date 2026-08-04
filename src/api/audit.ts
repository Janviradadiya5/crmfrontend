import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface AuditLogResponse {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  before_state: Record<string, unknown> | null;
  after_state: Record<string, unknown> | null;
  performed_by: string | null;
  created_at: string;
}

export const auditApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<AuditLogResponse>>('/audit/', { params })
      .then((r) => r.data),
};
