import api from './client';
import type { CustomerCreate, CustomerUpdate, CustomerResponse } from '@/types/customer';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const customersApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<CustomerResponse>>('/customers/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<CustomerResponse>>(`/customers/${id}`)
      .then((r) => r.data.data),

  create: (data: CustomerCreate) =>
    api.post<ApiResponse<CustomerResponse>>('/customers/', data)
      .then((r) => r.data.data),

  update: (id: string, data: CustomerUpdate, expectedVersion: number) =>
    api.put<ApiResponse<CustomerResponse>>(`/customers/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/customers/${id}`),
};
