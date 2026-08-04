import { useQuery } from '@tanstack/react-query';
import { searchApi } from '@/api/search';

export function useGlobalSearch(query: string) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => searchApi.global(query),
    enabled: query.length > 2,
  });
}
