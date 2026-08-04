import api from './client';
import type { CompanyCreate, CompanyUpdate, CompanyResponse } from '@/types/company';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const companiesApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<CompanyResponse>>('/companies/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<CompanyResponse>>(`/companies/${id}`)
      .then((r) => r.data.data),

  create: (data: CompanyCreate) =>
    api.post<ApiResponse<CompanyResponse>>('/companies/', data)
      .then((r) => r.data.data),

  update: (id: string, data: CompanyUpdate, expectedVersion: number) =>
    api.put<ApiResponse<CompanyResponse>>(`/companies/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/companies/${id}`),
};
