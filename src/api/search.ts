import api from './client';
import type { ApiResponse } from '@/types/api';

export const searchApi = {
  global: (query: string) =>
    api.get<ApiResponse<{
      leads: Array<{ id: string; type: string; title: string; subtitle: string; status: string; created_at: string; url_path: string }>;
      customers: Array<{ id: string; type: string; title: string; subtitle: string; status: string; created_at: string; url_path: string }>;
      deals: Array<{ id: string; type: string; title: string; subtitle: string; status: string; created_at: string; url_path: string }>;
      invoices: Array<{ id: string; type: string; title: string; subtitle: string; status: string; created_at: string; url_path: string }>;
      tickets: Array<{ id: string; type: string; title: string; subtitle: string; status: string; created_at: string; url_path: string }>;
      results: Array<{ id: string; type: string; title: string; subtitle: string; status: string; created_at: string; url_path: string }>;
    }>>('/search/', { params: { q: query } }).then((r) => r.data.data),
};
