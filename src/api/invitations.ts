import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface InvitationResponse {
  id: string;
  email: string;
  role_id: string;
  role_name: string;
  invited_by: string;
  invited_by_name: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
}

export interface InvitationCreate {
  email: string;
  role_id: string;
}

export const invitationsApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<InvitationResponse>>('/invitations/', { params })
      .then((r) => r.data),

  create: (data: InvitationCreate) =>
    api.post<ApiResponse<InvitationResponse>>('/invitations/', data)
      .then((r) => r.data.data),

  get: (id: string) =>
    api.get<ApiResponse<InvitationResponse>>(`/invitations/${id}`)
      .then((r) => r.data.data),

  resend: (id: string) =>
    api.post<ApiResponse<InvitationResponse>>(`/invitations/${id}/resend`)
      .then((r) => r.data.data),

  revoke: (id: string) =>
    api.post<ApiResponse<InvitationResponse>>(`/invitations/${id}/revoke`)
      .then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/invitations/${id}`),

  accept: (token: string, data: { password: string; first_name: string; last_name: string }) =>
    api.post<ApiResponse<{ access_token: string; refresh_token: string }>>(`/invitations/accept/${token}`, data)
      .then((r) => r.data),
};
