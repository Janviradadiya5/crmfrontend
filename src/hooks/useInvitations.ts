import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invitationsApi, type InvitationCreate } from '@/api/invitations';
import { toast } from 'sonner';

export function useInvitations(params: Record<string, unknown> = {}) {
  return useQuery({
    queryKey: ['invitations', params],
    queryFn: () => invitationsApi.list(params),
  });
}

export function useCreateInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: InvitationCreate) => invitationsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Invitation sent successfully');
    },
    onError: () => toast.error('Failed to send invitation'),
  });
}

export function useResendInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => invitationsApi.resend(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Invitation resent successfully');
    },
    onError: () => toast.error('Failed to resend invitation'),
  });
}

export function useRevokeInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => invitationsApi.revoke(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Invitation revoked');
    },
    onError: () => toast.error('Failed to revoke invitation'),
  });
}

export function useDeleteInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => invitationsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Invitation deleted');
    },
    onError: () => toast.error('Failed to delete invitation'),
  });
}
