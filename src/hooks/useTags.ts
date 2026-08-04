import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tagsApi } from '@/api/tags';
import type { TagCreate } from '@/types/tag';
import { toast } from 'sonner';

export function useTags(params = {}) {
  return useQuery({
    queryKey: ['tags', params],
    queryFn: () => tagsApi.list(params),
  });
}

export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: TagCreate) => tagsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] });
      toast.success('Tag created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create tag');
    },
  });
}

export function useUpdateTag(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ data, version }: { data: Partial<TagCreate>; version: number }) =>
      tagsApi.update(id, data, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] });
      toast.success('Tag updated successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to update tag');
      }
    },
  });
}

export function useDeleteTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tagsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] });
      toast.success('Tag deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete tag');
    },
  });
}

export function useAssignTagToCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, tagId }: { customerId: string; tagId: string }) =>
      tagsApi.assignToCustomer(customerId, tagId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] });
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Tag assigned successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to assign tag');
    },
  });
}

export function useRemoveTagFromCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ customerId, tagId }: { customerId: string; tagId: string }) =>
      tagsApi.removeFromCustomer(customerId, tagId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] });
      qc.invalidateQueries({ queryKey: ['customers'] });
      toast.success('Tag removed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to remove tag');
    },
  });
}
