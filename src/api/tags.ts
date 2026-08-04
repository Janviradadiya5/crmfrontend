import api from './client';
import type { TagResponse, TagCreate } from '@/types/tag';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const tagsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<TagResponse>>('/tags/', { params })
      .then((r) => r.data),

  create: (data: TagCreate) =>
    api.post<ApiResponse<TagResponse>>('/tags/', data)
      .then((r) => r.data.data),

  update: (id: string, data: Partial<TagCreate>, expectedVersion: number) =>
    api.put<ApiResponse<TagResponse>>(`/tags/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/tags/${id}`),

  // Assign a tag to a customer (backend expects /tags/assign)
  assignToCustomer: (customerId: string, tagId: string) =>
    api.post<ApiResponse<{ message: string }>>('/tags/assign', { customer_id: customerId, tag_id: tagId })
      .then((r) => r.data),

  // Remove a tag from a customer (backend route: /tags/customers/{customer_id}/tags/{tag_id})
  removeFromCustomer: (customerId: string, tagId: string) =>
    api.delete(`/tags/customers/${customerId}/tags/${tagId}`),
};
