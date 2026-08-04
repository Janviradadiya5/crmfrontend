import api from './client';
import type { LeadCreate, LeadUpdate, LeadResponse } from '@/types/lead';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const leadsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<LeadResponse>>('/leads/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<LeadResponse>>(`/leads/${id}`)
      .then((r) => r.data.data),

  create: (data: LeadCreate) =>
    api.post<ApiResponse<LeadResponse>>('/leads/', data)
      .then((r) => r.data.data),

  update: (id: string, data: LeadUpdate, expectedVersion: number) =>
    api.put<ApiResponse<LeadResponse>>(`/leads/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/leads/${id}`),

  convert: (id: string, expectedVersion: number) =>
    api.post<ApiResponse<{ message: string; customer_id: string; company_id: string }>>(
      `/leads/${id}/convert`,
      null,
      { params: { expected_version: expectedVersion } }
    ).then((r) => r.data.data),

  merge: (sourceLeadId: string, targetLeadId: string) =>
    api.post('/leads/merge', null, {
      params: { source_lead_id: sourceLeadId, target_lead_id: targetLeadId },
    }),
};
