import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { emailsApi } from '@/api/emails';
import { toast } from 'sonner';

export function useEmailTemplates(params: Record<string, unknown> = {}) {
  return useQuery({
    queryKey: ['emailTemplates', params],
    queryFn: () => emailsApi.listTemplates(params),
  });
}

export function useEmailTemplate(id: string) {
  return useQuery({
    queryKey: ['emailTemplate', id],
    queryFn: () => emailsApi.getTemplate(id),
    enabled: !!id,
  });
}

export function useCreateEmailTemplate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: { name: string; subject: string; body_html: string }) => 
      emailsApi.createTemplate(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailTemplates'] });
      toast.success('Email template created');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to create template');
    },
  });
}

export function useUpdateEmailTemplate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data, expectedVersion }: { id: string; data: Partial<{ name: string; subject: string; body_html: string }>; expectedVersion: number }) => 
      emailsApi.updateTemplate(id, data, expectedVersion),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailTemplates'] });
      toast.success('Email template updated');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to update template');
    },
  });
}

export function useDeleteEmailTemplate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => emailsApi.deleteTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailTemplates'] });
      toast.success('Email template deleted');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to delete template');
    },
  });
}

export function useEmailAccounts() {
  return useQuery({
    queryKey: ['emailAccounts'],
    queryFn: () => emailsApi.listAccounts(),
  });
}

export function useDisconnectAccount() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => emailsApi.disconnectAccount(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['emailAccounts'] });
      toast.success('Email account disconnected');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to disconnect account');
    },
  });
}

export function useSendEmail() {
  return useMutation({
    mutationFn: (data: Parameters<typeof emailsApi.send>[0]) => emailsApi.send(data),
    onSuccess: () => {
      toast.success('Email sent successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to send email');
    },
  });
}

export function useEmailThread(contactId: string) {
  return useQuery({
    queryKey: ['emailThread', contactId],
    queryFn: () => emailsApi.getThreads(contactId),
    enabled: !!contactId,
  });
}
