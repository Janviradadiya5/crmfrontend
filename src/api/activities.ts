import api from './client';
import type { ApiListResponse, ApiResponse } from '@/types/api';
import type { ActivityCreate, ActivityResponse } from '@/types/activity';

type ActivityListParams = {
  skip?: number;
  limit?: number;
  related_to_type?: string;
  related_to_id?: string;
  type?: string;
  performed_by?: string;
};

export const activitiesApi = {
  list: (params: ActivityListParams = {}) => {
    const { type, ...rest } = params;
    const queryParams = { ...rest, ...(type ? { activity_type: type } : {}) };
    return api.get<ApiListResponse<ActivityResponse>>('/activities/', { params: queryParams })
      .then((r) => r.data);
  },

  create: (data: ActivityCreate) =>
    api.post<ApiResponse<ActivityResponse>>('/activities/', data)
      .then((r) => r.data.data),
};
