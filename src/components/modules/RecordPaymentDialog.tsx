import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import type { InvoiceResponse } from '@/types/invoice';
import { useAddPayment } from '@/hooks/useInvoices';
import { useCurrency } from '@/hooks/usePermission';

interface Props {
  invoice: InvoiceResponse;
  isOpen: boolean;
  onClose: () => void;
}

export function RecordPaymentDialog({ invoice, isOpen, onClose }: Props) {
  const { currencySymbol } = useCurrency();
  const balanceDue = useMemo(() => (invoice.total_amount ?? 0) - (invoice.amount_paid ?? 0), [invoice]);

  const [amount, setAmount] = useState(String(balanceDue));
  const [method, setMethod] = useState('bank_transfer');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const addPayment = useAddPayment(invoice.id);

  useEffect(() => {
    if (isOpen) {
      setAmount(String(balanceDue));
      setMethod('bank_transfer');
      setReference('');
      setDate(new Date().toISOString().slice(0, 10));
    }
  }, [isOpen, balanceDue]);

  const submit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return toast.error('Enter a valid amount');
    if (!invoice.version) return toast.error('Invoice version not available');

    addPayment.mutate(
      {
        amount: amt,
        payment_method: method,
        transaction_id: reference || undefined,
        payment_date: date ? new Date(date).toISOString() : undefined,
        expected_version: invoice.version,
      },
      {
        onSuccess: () => {
          toast.success('Payment recorded');
          onClose();
        },
      }
    );
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Record Payment" maxWidth="md">
      <div className="space-y-4">
        <div>
          <div className="text-sm font-medium text-gray-700 mb-1">Amount</div>
          <Input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            disabled={addPayment.isPending}
          />
          <div className="text-xs text-gray-500 mt-1">Balance due: {currencySymbol}{Number(balanceDue).toFixed(2)}</div>
        </div>

        <div>
          <div className="text-sm font-medium text-gray-700 mb-1">Method</div>
          <Select value={method} onChange={(e) => setMethod(e.target.value)} disabled={addPayment.isPending}>
            <option value="bank_transfer">Bank Transfer</option>
            <option value="credit_card">Credit Card</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="other">Other</option>
          </Select>
        </div>

        <div>
          <div className="text-sm font-medium text-gray-700 mb-1">Reference / Transaction ID</div>
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Optional"
            disabled={addPayment.isPending}
          />
        </div>

        <div>
          <div className="text-sm font-medium text-gray-700 mb-1">Date</div>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={addPayment.isPending} />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={addPayment.isPending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={addPayment.isPending}>
            {addPayment.isPending ? 'Recording...' : 'Record Payment'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

