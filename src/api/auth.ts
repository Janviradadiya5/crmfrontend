import api from './client';
import type { 
  LoginRequest, 
  TokenResponse, 
  TwoFactorRequired, 
  TwoFactorVerifyRequest, 
  RegisterRequest,
  TwoFactorSetupResponse 
} from '@/types/auth';
import type { ApiResponse } from '@/types/api';

export const authApi = {
  login: async (data: LoginRequest) => {
    const params = new URLSearchParams();
    params.append('username', data.username);
    params.append('password', data.password);
    
    const response = await api.post<TokenResponse | TwoFactorRequired>('/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    return response.data;
  },

  register: async (data: RegisterRequest) => {
    const response = await api.post<ApiResponse<{ tenant_id: string; message: string }>>('/auth/register', data);
    return response.data;
  },

  refresh: async () => {
    const response = await api.post<TokenResponse>('/auth/refresh', {}, { withCredentials: true });
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  me: async () => {
    const response = await api.get<ApiResponse<any>>('/auth/me');
    return response.data;
  },

  refreshPermissions: async () => {
    const response = await api.get<ApiResponse<any>>('/auth/refresh-permissions');
    return response.data;
  },

  changePassword: async (data: { current_password: string; new_password: string }) => {
    const response = await api.put('/auth/change-password', data);
    return response.data;
  },

  forgotPassword: async (data: { email: string }) => {
    const response = await api.post('/auth/forgot-password', data);
    return response.data;
  },

  resetPassword: async (data: { token: string; new_password: string }) => {
    const response = await api.post('/auth/reset-password', data);
    return response.data;
  },

  setup2FA: async () => {
    const response = await api.post<ApiResponse<TwoFactorSetupResponse>>('/auth/2fa/setup');
    return response.data;
  },

  verify2FA: async (data: TwoFactorVerifyRequest) => {
    const response = await api.post<TokenResponse>('/auth/2fa/verify', data, { withCredentials: true });
    return response.data;
  },

  disable2FA: async () => {
    const response = await api.delete('/auth/2fa/disable');
    return response.data;
  },
};
