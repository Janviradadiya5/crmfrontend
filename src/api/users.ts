import api from './client';
import type { UserCreate, UserUpdate, UserResponse, InvitationResponse } from '@/types/user';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export const usersApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<UserResponse>>('/users/', { params })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<UserResponse>>(`/users/${id}`)
      .then((r) => r.data.data),

  me: () =>
    api.get<ApiResponse<UserResponse>>('/users/me')
      .then((r) => r.data.data),

  create: (data: UserCreate) =>
    api.post<ApiResponse<UserResponse>>('/users/', data)
      .then((r) => r.data.data),

  update: (id: string, data: UserUpdate, expectedVersion: number) =>
    api.put<ApiResponse<UserResponse>>(`/users/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/users/${id}`),

  invite: (data: { email: string; first_name: string; last_name: string; role_id: string }) =>
    api.post<ApiResponse<InvitationResponse>>('/users/invite', data)
      .then((r) => r.data.data),

  getLoginHistory: (id: string, params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<{ id: string; ip_address: string | null; user_agent: string | null; logged_in_at: string }>>(
      `/users/${id}/login-history`,
      { params }
    ).then((r) => r.data),

  listInvitations: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<InvitationResponse>>('/invitations/', { params })
      .then((r) => r.data),

  resendInvitation: (id: string) =>
    api.post(`/invitations/${id}/resend`),

  revokeInvitation: (id: string) =>
    api.delete(`/invitations/${id}`),

  acceptInvitation: (token: string, data: { first_name: string; last_name: string; password: string }) =>
    api.post<ApiResponse<{ access_token: string; refresh_token?: string }>>(`/invitations/accept`, { token, ...data })
      .then((r) => r.data.data),
};
