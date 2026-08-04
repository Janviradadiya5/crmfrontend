import api from './client';

export interface HealthResponse {
  status: string;
  version: string;
  timestamp: string;
}

export const healthApi = {
  check: () =>
    api.get<HealthResponse>('/health/')
      .then((r) => r.data),
};
