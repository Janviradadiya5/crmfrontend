import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface EmailMessageResponse {
  id: string;
  tenant_id: string;
  related_to_type: string | null;
  related_to_id: string | null;
  subject: string;
  to_email: string;
  from_email: string;
  body_html: string | null;
  message_id: string;
  thread_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export interface EmailMessageCreate {
  related_to_type?: string;
  related_to_id?: string;
  subject: string;
  to_email: string;
  from_email?: string;
  body_html: string;
  thread_id?: string;
}

export const emailMessagesApi = {
  list: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<EmailMessageResponse>>('/email-messages/', { params })
      .then((r) => r.data),

  getByEntity: (entityType: string, entityId: string, params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<EmailMessageResponse>>(`/email-messages/${entityType}/${entityId}`, { params })
      .then((r) => r.data),

  getThread: (threadId: string, params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<EmailMessageResponse>>(`/email-messages/thread/${threadId}`, { params })
      .then((r) => r.data),

  create: (data: EmailMessageCreate) =>
    api.post<ApiResponse<EmailMessageResponse>>('/email-messages/', data)
      .then((r) => r.data.data),

  get: (id: string) =>
    api.get<ApiResponse<EmailMessageResponse>>(`/email-messages/${id}`)
      .then((r) => r.data.data),
};
