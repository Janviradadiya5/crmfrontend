import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { quotationsApi } from '@/api/quotations';
import type { QuotationResponse } from '@/types/quotation';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';

type Decision = 'accept' | 'decline';

export function PublicQuotationAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const urlAction = searchParams.get('action'); // 'accept' | 'decline' | null
  const [quotation, setQuotation] = useState<QuotationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);

  const currencySymbol = useMemo(() => {
    const currency = quotation?.currency || 'USD';
    const symbols: Record<string, string> = {
      USD: '$',
      EUR: '€',
      GBP: '£',
      INR: '₹',
      AUD: 'A$',
      CAD: 'C$',
    };
    return symbols[currency] || '$';
  }, [quotation?.currency]);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      if (!token) {
        if (!isMounted) return;
        setError('This link is no longer valid.');
        setIsLoading(false);
        return;
      }

      try {
        const data = await quotationsApi.getPublicByToken(token);
        console.log('Quotation data from API:', data);
        if (!isMounted) return;
        setQuotation(data);
      } catch (e: any) {
        console.error('Error loading quotation:', e);
        if (!isMounted) return;
        setError(e?.response?.data?.detail || e?.response?.data?.message || 'This link is no longer valid.');
      } finally {
        if (!isMounted) return;
        setIsLoading(false);
      }
    }

    load();
    return () => {
      isMounted = false;
    };
  }, [token]);

  const totals = useMemo(() => {
    const subtotal = quotation?.subtotal ?? 0;
    const discount = quotation?.discount_amount ?? 0;
    const tax = quotation?.tax_amount ?? 0;
    const total = quotation?.total_amount ?? 0;
    return { subtotal, discount, tax, total };
  }, [quotation]);

  const submitDecision = async (d: Decision) => {
    if (!token) return;
    setIsSubmitting(true);
    try {
      await quotationsApi.respondToAcceptance(token, d);
      setDecision(d);
      toast.success(d === 'accept' ? 'Quotation accepted' : 'Quotation declined');
      setQuotation((prev) =>
        prev
          ? {
              ...prev,
              status: d === 'accept' ? 'Accepted' : 'Rejected',
            }
          : prev
      );
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || e?.response?.data?.message || 'Failed to submit response');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-600 gap-2">
        <Loader2 size={18} className="animate-spin" />
        Loading quotation...
      </div>
    );
  }

  if (!quotation || error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <Card className="max-w-lg w-full">
          <CardHeader>
            <CardTitle>Quotation Link</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-gray-700">{error || 'This link is no longer valid.'}</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isClosed = quotation.status === 'Accepted' || quotation.status === 'Rejected' || quotation.status === 'Expired';

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Logo size="md" showText />
          <Badge variant={quotation.status === 'Accepted' ? 'success' : quotation.status === 'Rejected' ? 'error' : 'default'}>
            {quotation.status}
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quotation #{quotation.quotation_number}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-500">Valid Until</div>
                  <div className="font-medium text-gray-900">
                    {quotation.valid_until ? new Date(quotation.valid_until).toLocaleDateString() : '—'}
                  </div>
                </div>
              </div>

              <div className="border rounded-lg overflow-hidden bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left px-4 py-2 font-semibold text-gray-700">Item</th>
                      <th className="text-right px-4 py-2 font-semibold text-gray-700">Qty</th>
                      <th className="text-right px-4 py-2 font-semibold text-gray-700">Price</th>
                      <th className="text-right px-4 py-2 font-semibold text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(quotation.line_items || []).map((li) => (
                      <tr key={li.id} className="border-b last:border-b-0">
                        <td className="px-4 py-2 text-gray-900">{li.item_name_snapshot}</td>
                        <td className="px-4 py-2 text-right text-gray-700">{li.quantity}</td>
                        <td className="px-4 py-2 text-right text-gray-700">{currencySymbol}{Number(li.unit_price_snapshot ?? 0).toFixed(2)}</td>
                        <td className="px-4 py-2 text-right font-medium text-gray-900">{currencySymbol}{Number(li.line_total ?? 0).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <div className="w-full max-w-sm text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="text-gray-900 font-medium">{currencySymbol}{Number(totals.subtotal).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Discount</span>
                    <span className="text-gray-900 font-medium">-{currencySymbol}{Number(totals.discount).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax</span>
                    <span className="text-gray-900 font-medium">{currencySymbol}{Number(totals.tax).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t">
                    <span className="text-gray-900 font-semibold">Total</span>
                    <span className="text-gray-900 font-semibold">{currencySymbol}{Number(totals.total).toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {!isClosed && (
                <div className="flex gap-3 justify-end">
                  <Button variant="secondary" onClick={() => submitDecision('decline')} disabled={isSubmitting}>
                    Decline
                  </Button>
                  <Button variant="primary" onClick={() => submitDecision('accept')} disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : 'Accept Quotation'}
                  </Button>
                </div>
              )}

              {isClosed && (
                <div className="text-sm text-gray-700">
                  {decision === 'accept' || quotation.status === 'Accepted'
                    ? 'Thank you. This quotation has been accepted.'
                    : decision === 'decline' || quotation.status === 'Rejected'
                      ? 'This quotation has been declined.'
                      : 'This quotation is no longer available.'}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

