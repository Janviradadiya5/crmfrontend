import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cannedResponsesApi } from '@/api/canned-responses';
import type { CannedResponseCreate, CannedResponseUpdate } from '@/api/canned-responses';
import { toast } from 'sonner';

export function useCannedResponses(params = {}) {
  return useQuery({
    queryKey: ['cannedResponses', params],
    queryFn: () => cannedResponsesApi.list(params),
  });
}

export function useCreateCannedResponse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CannedResponseCreate) => cannedResponsesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cannedResponses'] });
      toast.success('Canned response created');
    },
    onError: () => toast.error('Failed to create canned response'),
  });
}

export function useUpdateCannedResponse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, version }: { id: string; data: CannedResponseUpdate; version: number }) =>
      cannedResponsesApi.update(id, data, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cannedResponses'] });
      toast.success('Canned response updated');
    },
    onError: () => toast.error('Failed to update canned response'),
  });
}

export function useDeleteCannedResponse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cannedResponsesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cannedResponses'] });
      toast.success('Canned response deleted');
    },
    onError: () => toast.error('Failed to delete canned response'),
  });
}
