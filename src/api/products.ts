import api from './client';
import type { ProductCreate, ProductUpdate, ProductResponse } from '@/types/product';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const productsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<ProductResponse>>('/products/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<ProductResponse>>(`/products/${id}`)
      .then((r) => r.data.data),

  create: (data: ProductCreate) =>
    api.post<ApiResponse<ProductResponse>>('/products/', data)
      .then((r) => r.data.data),

  update: (id: string, data: ProductUpdate, expectedVersion: number) =>
    api.put<ApiResponse<ProductResponse>>(`/products/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/products/${id}`),
};
