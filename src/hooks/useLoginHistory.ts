import { useQuery } from '@tanstack/react-query';
import { loginHistoryApi } from '@/api/login-history';

export function useLoginHistory(params = {}) {
  return useQuery({
    queryKey: ['loginHistory', params],
    queryFn: () => loginHistoryApi.list(params),
  });
}

export function useUserLoginHistory(userId: string, params = {}) {
  return useQuery({
    queryKey: ['loginHistory', 'user', userId, params],
    queryFn: () => loginHistoryApi.getByUser(userId, params),
    enabled: !!userId,
  });
}
