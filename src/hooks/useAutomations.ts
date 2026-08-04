import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { automationsApi } from '@/api/automations';
import type { AutomationRuleCreate, AutomationRuleUpdate } from '@/types/automation';
import { toast } from 'sonner';

export function useAutomations(params = {}) {
  return useQuery({
    queryKey: ['automations', params],
    queryFn: () => automationsApi.list(params),
  });
}

export function useAutomation(id: string) {
  return useQuery({
    queryKey: ['automation', id],
    queryFn: () => automationsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateAutomation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: AutomationRuleCreate) => automationsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['automations'] });
      toast.success('Automation created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create automation');
    },
  });
}

export function useUpdateAutomation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, version }: { id: string; data: AutomationRuleUpdate; version: number }) =>
      automationsApi.update(id, data, version),
    onSuccess: (_result, variables) => {
      qc.invalidateQueries({ queryKey: ['automations'] });
      qc.invalidateQueries({ queryKey: ['automation', variables.id] });
      toast.success('Automation updated successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to update automation');
      }
    },
  });
}

export function useDeleteAutomation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => automationsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['automations'] });
      toast.success('Automation deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete automation');
    },
  });
}

export function useAutomationHistory(params = {}) {
  return useQuery({
    queryKey: ['automations', 'history', params],
    queryFn: () => automationsApi.getHistory(params),
  });
}

export function useDeadLetterQueue() {
  return useQuery({
    queryKey: ['automations', 'dlq'],
    queryFn: () => automationsApi.getDeadLetterQueue(),
  });
}
