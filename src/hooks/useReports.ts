import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi } from '@/api/reports';
import { toast } from 'sonner';

export function useDashboardKPIs(params: { start_date?: string; end_date?: string; preset?: string } = {}) {
  // Extract only start_date and end_date for API call
  const apiParams = {
    start_date: params.start_date,
    end_date: params.end_date,
  };
  return useQuery({
    queryKey: ['dashboardKPIs', params],
    queryFn: () => reportsApi.dashboard(apiParams),
  });
}

export function useSalesReport(params: { start_date?: string; end_date?: string; preset?: string } = {}) {
  // Extract only start_date and end_date for API call
  const apiParams = {
    start_date: params.start_date,
    end_date: params.end_date,
  };
  return useQuery({
    queryKey: ['salesReport', params],
    queryFn: () => reportsApi.sales(apiParams),
  });
}

export function useLeadsReport(params: { start_date?: string; end_date?: string; preset?: string } = {}) {
  // Extract only start_date and end_date for API call
  const apiParams = {
    start_date: params.start_date,
    end_date: params.end_date,
  };
  return useQuery({
    queryKey: ['leadsReport', params],
    queryFn: () => reportsApi.leads(apiParams),
  });
}

export function useSupportReport(params: { start_date?: string; end_date?: string } = {}) {
  return useQuery({
    queryKey: ['supportReport', params],
    queryFn: () => reportsApi.support(params),
  });
}

export function useFinanceReport(params: { start_date?: string; end_date?: string } = {}) {
  return useQuery({
    queryKey: ['financeReport', params],
    queryFn: () => reportsApi.finance(params),
  });
}

// useMutation — not useQuery — because it triggers a POST side-effect (DB view refresh)
export function useRefreshReports() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => reportsApi.refresh(),
    onSuccess: () => {
      // Invalidate all report queries so they re-fetch with fresh data
      qc.invalidateQueries({ queryKey: ['dashboardKPIs'] });
      qc.invalidateQueries({ queryKey: ['salesReport'] });
      qc.invalidateQueries({ queryKey: ['leadsReport'] });
      qc.invalidateQueries({ queryKey: ['supportReport'] });
      qc.invalidateQueries({ queryKey: ['financeReport'] });
      toast.success('Reports refreshed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message ?? 'Failed to refresh reports');
    },
  });
}
