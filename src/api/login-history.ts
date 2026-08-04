import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface LoginHistoryResponse {
  id: string;
  user_id: string;
  tenant_id: string;
  ip_address: string | null;
  user_agent: string | null;
  logged_in_at: string;
  logged_out_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export const loginHistoryApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<LoginHistoryResponse>>('/login-history/', { params })
      .then((r) => r.data),

  getByUser: (userId: string, params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<LoginHistoryResponse>>(`/login-history/user/${userId}`, { params })
      .then((r) => r.data),
};
