import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dealsApi } from '@/api/deals';
import type { DealCreate, DealUpdate } from '@/types/deal';
import { toast } from 'sonner';

export function useDeals(params = {}) {
  return useQuery({
    queryKey: ['deals', params],
    queryFn: () => dealsApi.list(params),
  });
}

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deal', id],
    queryFn: () => dealsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: DealCreate) => dealsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals'] });
      toast.success('Deal created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create deal');
    },
  });
}

export function useUpdateDeal(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ data, version }: { data: DealUpdate; version: number }) =>
      dealsApi.update(id, data, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals'] });
      qc.invalidateQueries({ queryKey: ['deal', id] });
      toast.success('Deal updated successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to update deal');
      }
    },
  });
}

export function useDeleteDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dealsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals'] });
      toast.success('Deal deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete deal');
    },
  });
}

export function useReopenDeal(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (version: number) => dealsApi.reopen(id, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['deals'] });
      qc.invalidateQueries({ queryKey: ['deal', id] });
      toast.success('Deal reopened successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to reopen deal');
      }
    },
  });
}
