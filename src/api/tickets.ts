import api from './client';
import type { TicketResponse } from '@/types/ticket';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const ticketsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<TicketResponse>>('/tickets/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<TicketResponse>>(`/tickets/${id}`)
      .then((r) => r.data.data),

  create: (data: { subject: string; description: string; priority?: string; customer_id?: string; assigned_to?: string }) =>
    api.post<ApiResponse<TicketResponse>>('/tickets/', data)
      .then((r) => r.data.data),

  update: (id: string, data: any, expectedVersion: number) =>
    api.put<ApiResponse<TicketResponse>>(`/tickets/${id}`, { ...data, expected_version: expectedVersion })
      .then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/tickets/${id}`),

  addReply: (id: string, data: { reply_text: string; is_internal_note?: boolean }) =>
    api.post(`/tickets/${id}/replies`, data),

  listCannedResponses: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<any>>('/canned-responses/', { params })
      .then((r) => r.data),

  createCannedResponse: (data: { title: string; content: string }) =>
    api.post<ApiResponse<any>>('/canned-responses/', data)
      .then((r) => r.data.data),

  updateCannedResponse: (id: string, data: { title: string; content: string }) =>
    api.put<ApiResponse<any>>(`/canned-responses/${id}`, data)
      .then((r) => r.data.data),

  deleteCannedResponse: (id: string) =>
    api.delete(`/canned-responses/${id}`),
};
