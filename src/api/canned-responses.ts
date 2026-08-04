import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface CannedResponseResponse {
  id: string;
  tenant_id: string;
  name: string;
  category: string;
  subject: string;
  body: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export interface CannedResponseCreate {
  name: string;
  category: string;
  subject: string;
  body: string;
}

export interface CannedResponseUpdate {
  name?: string;
  category?: string;
  subject?: string;
  body?: string;
  is_active?: boolean;
}

export const cannedResponsesApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<CannedResponseResponse>>('/canned-responses/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<CannedResponseResponse>>(`/canned-responses/${id}`)
      .then((r) => r.data.data),

  create: (data: CannedResponseCreate) =>
    api.post<ApiResponse<CannedResponseResponse>>('/canned-responses/', data)
      .then((r) => r.data.data),

  update: (id: string, data: CannedResponseUpdate, expectedVersion: number) =>
    api.put<ApiResponse<CannedResponseResponse>>(`/canned-responses/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/canned-responses/${id}`),
};
