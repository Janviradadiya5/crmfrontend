import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';
import type { QuotationCreate } from '@/types/quotation';

export const quotationsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<any>>('/quotations/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<any>>(`/quotations/${id}`)
      .then((r) => r.data.data),

  create: (data: QuotationCreate) =>
    api.post<ApiResponse<any>>('/quotations/', data)
      .then((r) => r.data.data),

  update: (id: string, data: QuotationCreate, expectedVersion: number) =>
    api.put<ApiResponse<any>>(`/quotations/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  updateStatus: (id: string, status: string, expectedVersion: number) =>
    api.put<ApiResponse<any>>(`/quotations/${id}/status`, { status, expected_version: expectedVersion })
      .then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/quotations/${id}`),

  generatePdf: (id: string) =>
    api.post<ApiResponse<{ pdf_url: string }>>(`/quotations/${id}/generate-pdf`)
      .then((r) => r.data.data),

  getPublicByToken: (token: string) =>
    api.get<ApiResponse<any>>(`/quotations/accept/${token}`)
      .then((r) => r.data.data),

  respondToAcceptance: (token: string, decision: 'accept' | 'decline') =>
    api.post<ApiResponse<any>>(`/quotations/accept/${token}`, { decision })
      .then((r) => r.data.data),

  getPublicQuotation: (token: string) =>
    api.get<ApiResponse<any>>(`/quotations/accept/${token}`)
      .then((r) => r.data.data),

  acceptPublicQuotation: (token: string) =>
    api.post<ApiResponse<any>>(`/quotations/accept/${token}`, { decision: 'accept' })
      .then((r) => r.data.data),

  rejectPublicQuotation: (token: string) =>
    api.post<ApiResponse<any>>(`/quotations/accept/${token}`, { decision: 'decline' })
      .then((r) => r.data.data),
};
