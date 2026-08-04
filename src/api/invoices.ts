import api from './client';
import type { InvoiceCreate, InvoiceResponse, PaymentCreate } from '@/types/invoice';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const invoicesApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<InvoiceResponse>>('/invoices/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<InvoiceResponse>>(`/invoices/${id}`)
      .then((r) => r.data.data),

  create: (data: InvoiceCreate) =>
    api.post<ApiResponse<InvoiceResponse>>('/invoices/', data)
      .then((r) => r.data.data),

  update: (id: string, data: InvoiceCreate, expectedVersion: number) =>
    api.put<ApiResponse<InvoiceResponse>>(`/invoices/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  updateStatus: (id: string, data: { status: string; expected_version: number }) =>
    api.put(`/invoices/${id}/status`, data),

  delete: (id: string) =>
    api.delete(`/invoices/${id}`),

  recordPayment: (id: string, data: PaymentCreate) =>
    api.post(`/invoices/${id}/payments`, data),

  getPayments: (id: string) =>
    api.get(`/invoices/${id}/payments`),

  generatePDF: (id: string) =>
    api.post<ApiResponse<{ pdf_url: string }>>(`/invoices/${id}/generate-pdf`)
      .then((r) => r.data.data),
};
