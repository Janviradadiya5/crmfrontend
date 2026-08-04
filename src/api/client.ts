import axios from 'axios';
import { useAuthStore } from '@/stores/authStore';

const resolvedBaseUrl = (() => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl) return envUrl;
  return '/api/v1';
})();

const api = axios.create({
  baseURL: resolvedBaseUrl,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

// ── Request: attach access token ─────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    try {
      const token = useAuthStore.getState().accessToken;
      if (token) config.headers.Authorization = `Bearer ${token}`;
    } catch {}
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response: auto-refresh on 401 ────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // Normalise 422 validation errors to a readable message
    if (error.response?.status === 422 && Array.isArray(error.response?.data?.detail)) {
      const msg = error.response.data.detail
        .map((d: any) => {
          const field = d.loc?.[d.loc.length - 1] || 'Field';
          return `${field}: ${d.msg}`;
        })
        .join(' | ');
      if (!error.response.data.message) {
        error.response.data.message = `Validation Error → ${msg}`;
      }
    }

    // Only attempt refresh on 401 and only once per request
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      // Never try to refresh auth-endpoint failures — that would cause infinite loops.
      // Also skip refreshing if there's no token at all (e.g. fresh login page load).
      const url: string = original.url ?? '';
      const isAuthEndpoint =
        url.includes('/auth/login') ||
        url.includes('/auth/refresh') ||
        url.includes('/auth/register') ||
        url.includes('/auth/2fa/verify');

      if (isAuthEndpoint) {
        return Promise.reject(error);
      }

      // Don't redirect to login if we're currently on an auth page
      // (e.g. the 2FA screen — stale token in storage should not abort 2FA flow)
      const onAuthPage = ['/login', '/register', '/accept-invitation'].some(
        (p) => window.location.pathname.startsWith(p)
      );

      if (onAuthPage) {
        // Just silently reject — AuthProvider handles cleanup without redirect
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post(
          `${resolvedBaseUrl}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        useAuthStore.getState().setTokens(data.access_token);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch (refreshError) {
        // Refresh failed — clear session and send to login
        useAuthStore.getState().logout();
        if (!onAuthPage) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
