import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { activitiesApi } from '@/api/activities';
import type { ActivityCreate } from '@/types/activity';
import { toast } from 'sonner';

export function useActivities(params: Record<string, unknown> = {}) {
  return useQuery({
    queryKey: ['activities', params],
    queryFn: () => activitiesApi.list(params),
  });
}

export function useCreateActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ActivityCreate) => activitiesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['activities'] });
      toast.success('Activity logged successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || error.response?.data?.detail || 'Failed to log activity');
    },
  });
}
