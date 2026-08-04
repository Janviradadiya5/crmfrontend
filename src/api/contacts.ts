import api from './client';
import type { ContactCreate, ContactUpdate, ContactResponse } from '@/types/contact';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const contactsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<ContactResponse>>('/contacts/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<ContactResponse>>(`/contacts/${id}`)
      .then((r) => r.data.data),

  create: (data: ContactCreate) =>
    api.post<ApiResponse<ContactResponse>>('/contacts/', data)
      .then((r) => r.data.data),

  update: (id: string, data: ContactUpdate, expectedVersion: number) =>
    api.put<ApiResponse<ContactResponse>>(`/contacts/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/contacts/${id}`),
};
