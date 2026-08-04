import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';

export interface EmailMessageResponse {
  id: string;
  subject: string;
  to_email: string;
  from_email: string | null;
  status: string;
  message_id: string | null;
  thread_id: string | null;
  related_to_type: string | null;
  related_to_id: string | null;
  tenant_id: string;
  created_at: string;
}

export interface EmailTemplateResponse {
  id: string;
  name: string;
  subject: string;
  body_html: string;
  tenant_id: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface EmailAccountResponse {
  id: string;
  provider: string;
  email_address: string;
  is_primary: boolean;
  tenant_id: string;
  version: number;
}

export interface EmailThread {
  thread_id: string | null;
  subject: string;
  message_count: number;
  last_sent_at: string | null;
  messages: Array<{
    id: string;
    subject: string;
    to_email: string;
    from_email: string | null;
    status: string;
    sent_at: string | null;
  }>;
}

export interface SendEmailRequest {
  to_email: string;
  subject: string;
  body_html?: string;
  template_id?: string;
  template_vars?: Record<string, unknown>;
  related_to_type?: string;
  related_to_id?: string;
  include_generated_pdf?: boolean;
  attachment_ids?: string[];
}

export const emailsApi = {
  // ── Messages ────────────────────────────────────────────────────────────
  listMessages: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<EmailMessageResponse>>('/emails/messages', { params })
      .then((r) => r.data),

  send: (data: SendEmailRequest) =>
    api.post<ApiResponse<EmailMessageResponse>>('/emails/send', data)
      .then((r) => r.data.data),

  // Thread view per contact
  getThreads: (contactId: string, params: Record<string, unknown> = {}) =>
    api.get<ApiResponse<EmailThread[]>>(`/emails/threads/${contactId}`, { params })
      .then((r) => r.data.data),

  // ── Templates ───────────────────────────────────────────────────────────
  listTemplates: (params: Record<string, unknown> = {}) =>
    api.get<ApiListResponse<EmailTemplateResponse>>('/emails/templates', { params })
      .then((r) => r.data),

  getTemplate: (id: string) =>
    api.get<ApiResponse<EmailTemplateResponse>>(`/emails/templates/${id}`)
      .then((r) => r.data.data),

  createTemplate: (data: { name: string; subject: string; body_html: string }) =>
    api.post<ApiResponse<EmailTemplateResponse>>('/emails/templates', data)
      .then((r) => r.data.data),

  updateTemplate: (id: string, data: Partial<{ name: string; subject: string; body_html: string }>, expectedVersion: number) =>
    api.put<ApiResponse<EmailTemplateResponse>>(`/emails/templates/${id}`, data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data.data),

  deleteTemplate: (id: string) =>
    api.delete(`/emails/templates/${id}`),

  // ── OAuth2 Accounts ─────────────────────────────────────────────────────
  getConnectUrl: (provider: 'google' | 'microsoft') =>
    api.get<ApiResponse<{ auth_url: string }>>(`/emails/oauth/${provider}/connect`)
      .then((r) => r.data.data),

  listAccounts: () =>
    api.get<ApiResponse<EmailAccountResponse[]>>('/emails/accounts')
      .then((r) => r.data.data),

  disconnectAccount: (id: string) =>
    api.delete(`/emails/accounts/${id}`),
};
