import api from './client';
import type { RoleResponse } from '@/types/role';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const rolesApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<RoleResponse>>('/roles/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<RoleResponse>>(`/roles/${id}`)
      .then((r) => r.data.data),

  create: (data: { name: string; description?: string; permissions: string[] }) =>
    api.post<ApiResponse<RoleResponse>>('/roles/', data)
      .then((r) => r.data.data),

  update: (id: string, data: { name?: string; description?: string; permissions?: string[] }, expectedVersion: number) =>
    api.put<ApiResponse<RoleResponse>>(`/roles/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/roles/${id}`),
};
