import { useQuery } from '@tanstack/react-query';
import { automationHistoryApi } from '@/api/automation-history';

export function useAutomationHistory(params: Record<string, unknown> = {}) {
  return useQuery({
    queryKey: ['automationHistory', params],
    queryFn: () => automationHistoryApi.list(params),
  });
}

export function useAutomationHistoryDetail(id: string) {
  return useQuery({
    queryKey: ['automationHistory', id],
    queryFn: () => automationHistoryApi.get(id),
    enabled: !!id,
  });
}
