import api from './client';
import type { DealCreate, DealUpdate, DealResponse } from '@/types/deal';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const dealsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<DealResponse>>('/deals/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<DealResponse>>(`/deals/${id}`)
      .then((r) => r.data.data),

  create: (data: DealCreate) =>
    api.post<ApiResponse<DealResponse>>('/deals/', data)
      .then((r) => r.data.data),

  update: (id: string, data: DealUpdate, expectedVersion: number) =>
    api.put<ApiResponse<DealResponse>>(`/deals/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/deals/${id}`),

  reopen: (id: string, expectedVersion: number) =>
    api.post<ApiResponse<DealResponse>>(`/deals/${id}/reopen`, null, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),
};
