import api from './client';
import type { TenantSettingsResponse, TenantSettingsUpdate } from '@/types/settings';
import type { ApiResponse } from '@/types/api';

export const settingsApi = {
  get: () =>
    api.get<ApiResponse<TenantSettingsResponse>>('/settings/')
      .then((r) => r.data),

  update: (data: TenantSettingsUpdate, expectedVersion: number) =>
    api.put<ApiResponse<TenantSettingsResponse>>('/settings/', data, {
      params: { expected_version: expectedVersion },
    }).then((r) => r.data),

  getApiKey: () =>
    api.get<ApiResponse<{ api_key: string }>>('/settings/api-key')
      .then((r) => r.data),

  regenerateApiKey: () =>
    api.post<ApiResponse<{ api_key: string }>>('/settings/api-key/regenerate')
      .then((r) => r.data),

  testSmtp: (config: { host: string; port: number; user: string; password: string; from_email: string; tls: boolean }) =>
    api.post<ApiResponse<{ success: boolean; message: string }>>('/settings/test-smtp', config)
      .then((r) => r.data),
};
