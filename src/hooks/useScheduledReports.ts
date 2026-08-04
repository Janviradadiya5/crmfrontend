import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { scheduledReportsApi, type ScheduledReportCreate, type ScheduledReportUpdate } from '@/api/scheduled-reports';
import { toast } from 'sonner';

export function useScheduledReports() {
  return useQuery({
    queryKey: ['scheduledReports'],
    queryFn: () => scheduledReportsApi.list(),
  });
}

export function useCreateScheduledReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ScheduledReportCreate) => scheduledReportsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scheduledReports'] });
      toast.success('Scheduled report created');
    },
    onError: () => toast.error('Failed to create scheduled report'),
  });
}

export function useUpdateScheduledReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data, version }: { id: string; data: Partial<ScheduledReportUpdate>; version: number }) =>
      scheduledReportsApi.update(id, data, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scheduledReports'] });
      toast.success('Scheduled report updated');
    },
    onError: (error: any) => {
      if (error?.response?.status === 409) {
        toast.error('Conflict: Report was updated by someone else. Please refresh.');
      } else {
        toast.error('Failed to update scheduled report');
      }
    },
  });
}

export function useDeleteScheduledReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => scheduledReportsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['scheduledReports'] });
      toast.success('Scheduled report deleted');
    },
    onError: () => toast.error('Failed to delete scheduled report'),
  });
}
