import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { quotationsApi } from '@/api/quotations';
import type { QuotationCreate } from '@/types/quotation';
import { toast } from 'sonner';

export function useQuotations(params = {}) {
  return useQuery({
    queryKey: ['quotations', params],
    queryFn: () => quotationsApi.list(params),
  });
}

export function useQuotation(id: string) {
  return useQuery({
    queryKey: ['quotation', id],
    queryFn: () => quotationsApi.get(id),
    enabled: !!id,
  });
}

export function useCreateQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: QuotationCreate) => quotationsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create quotation');
    },
  });
}

export function useUpdateQuotation(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ data, version }: { data: QuotationCreate; version: number }) =>
      quotationsApi.update(id, data, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['quotation', id] });
      toast.success('Quotation updated successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to update quotation');
      }
    },
  });
}

export function useUpdateQuotationStatus(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ status, version }: { status: string; version: number }) =>
      quotationsApi.updateStatus(id, status, version),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      qc.invalidateQueries({ queryKey: ['quotation', id] });
      toast.success('Quotation status updated successfully');
    },
    onError: (error: any) => {
      if (error.response?.status === 409) {
        toast.error('Conflict: This record was changed by someone else. Please refresh.');
      } else {
        toast.error(error.response?.data?.message || 'Failed to update quotation status');
      }
    },
  });
}

export function useDeleteQuotation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => quotationsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete quotation');
    },
  });
}

export function useGenerateQuotationPdf() {
  return useMutation({
    mutationFn: (quotationId: string) => quotationsApi.generatePdf(quotationId),
    onSuccess: (data: any) => {
      if (data && data.pdf_url) {
        window.open(data.pdf_url, '_blank');
        toast.success('PDF generated successfully');
      } else {
        toast.error('Failed to get PDF URL');
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to generate PDF');
    },
  });
}
