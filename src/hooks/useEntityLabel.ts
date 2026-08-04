import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import { useQuotations } from '@/hooks/useQuotations';

export function useCustomerLabel(id?: string) {
  const { data } = useCustomers({ skip: 0, limit: 200 });
  const customer = data?.data?.find((c) => c.id === id);
  return customer ? `${customer.first_name} ${customer.last_name ?? ''}`.trim() : id;
}

export function useDealLabel(id?: string) {
  const { data } = useDeals({ skip: 0, limit: 200 });
  const deal = data?.data?.find((d) => d.id === id);
  return deal ? deal.name : id;
}

export function useQuotationLabel(id?: string) {
  const { data } = useQuotations({ skip: 0, limit: 200 });
  const quotation = data?.data?.find((q) => q.id === id);
  return quotation ? quotation.quotation_number : id;
}

