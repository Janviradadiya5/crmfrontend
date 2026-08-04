import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { EntitySelect } from '../ui/EntitySelect';
import { FormSection, FormField, FormRow } from '../ui/ProfessionalForm';
import { ProductSearch } from './ProductSearch';
import type { InvoiceCreate } from '@/types/invoice';
import { invoiceSchema, type InvoiceForm } from '@/lib/validations';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import { useQuotations } from '@/hooks/useQuotations';
import type { ProductResponse } from '@/types/product';
import { FileText, Calendar, Package, Plus, Trash2, RefreshCw } from 'lucide-react';

interface InvoiceFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: InvoiceCreate) => void;
  initialData?: Partial<InvoiceForm>;
}

export function InvoiceFormDrawer({ isOpen, onClose, onSubmit, initialData }: InvoiceFormDrawerProps) {
  const { data: customersData } = useCustomers({ limit: 200 });
  const { data: dealsData } = useDeals({ limit: 200 });
  const { data: quotationsData } = useQuotations({ limit: 200 });

  const customers = (customersData?.data ?? []).map(c => ({ id: c.id, label: `${c.first_name} ${c.last_name ?? ''}`.trim() }));
  const deals = (dealsData?.data ?? []).map(d => ({ id: d.id, label: d.name }));
  const quotations = (quotationsData?.data ?? []).map(q => ({ id: q.id, label: `${q.quotation_number || q.id.slice(0, 8)} - ${q.customer_id ? 'Customer' : 'No Customer'}` }));

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    control,
    watch,
    setValue,
  } = useForm<InvoiceForm>({
    resolver: zodResolver(invoiceSchema),
    mode: 'onChange',
    defaultValues: {
      customer_id: initialData?.customer_id || '',
      quotation_id: initialData?.quotation_id || '',
      deal_id: initialData?.deal_id || '',
      due_date: initialData?.due_date || '',
      discount_amount: initialData?.discount_amount?.toString() || '',
      recurrence_rule: initialData?.recurrence_rule || undefined,
      line_items: initialData?.line_items || [{ item_name: '', quantity: '1', unit_price: '0' }],
    },
  });

  const { fields, append, remove, update } = useFieldArray({
    control,
    name: 'line_items',
  });

  const handleProductSelect = (index: number, productId: string | null, product: ProductResponse | null) => {
    if (product) {
      update(index, {
        ...fields[index],
        product_service_id: productId ?? undefined,
        item_name: product.name,
        unit_price: product.unit_price.toString(),
        tax_rate: product.tax_rate.toString(),
      });
    } else {
      update(index, {
        ...fields[index],
        product_service_id: undefined,
      });
    }
  };

  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: InvoiceForm) => {
    const submitData: InvoiceCreate = {
      customer_id: data.customer_id,
      quotation_id: data.quotation_id || undefined,
      deal_id: data.deal_id || undefined,
      due_date: data.due_date,
      discount_amount: data.discount_amount ? parseFloat(data.discount_amount) : 0,
      recurrence_rule: (data.recurrence_rule as any) || undefined,
      line_items: data.line_items && data.line_items.length > 0
        ? data.line_items.map(item => ({
            product_service_id: item.product_service_id || undefined,
            item_name: item.item_name || undefined,
            quantity: item.quantity ? parseFloat(item.quantity) : 1,
            unit_price: item.unit_price ? parseFloat(item.unit_price) : 0,
            tax_rate: item.tax_rate ? parseFloat(item.tax_rate) : 0,
          }))
        : [],
    };
    onSubmit(submitData);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Invoice' : 'New Invoice'}
      subtitle="Fill in the details below to create or update an invoice"
      icon={<FileText size={20} />}
      maxWidth="3xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="invoice-form" disabled={!isValid}>
            {initialData ? 'Save Changes' : 'Create Invoice'}
          </Button>
        </div>
      }
    >
      <form id="invoice-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Invoice Details */}
        <FormSection title="Invoice Details" icon={<FileText size={18} />}>
          <FormField id="customer_id" label="Customer" required error={errors.customer_id?.message} hint="Select the customer this invoice is for">
            <EntitySelect
              value={watch('customer_id')}
              onChange={(val) => setValue('customer_id', val, { shouldValidate: true })}
              options={customers}
              placeholder="Select customer..."
            />
          </FormField>
          <FormRow>
            <FormField id="deal_id" label="Related Deal" error={errors.deal_id?.message} hint="Optional — link this invoice to a deal">
              <EntitySelect
                value={watch('deal_id')}
                onChange={(val) => setValue('deal_id', val, { shouldValidate: true })}
                options={deals}
                placeholder="Select deal (optional)..."
              />
            </FormField>
            <FormField id="quotation_id" label="Quotation" error={errors.quotation_id?.message} hint="Optional — link this invoice to a quotation">
              <EntitySelect
                value={watch('quotation_id')}
                onChange={(val) => setValue('quotation_id', val, { shouldValidate: true })}
                options={quotations}
                placeholder="Select quotation (optional)..."
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Invoice Terms */}
        <FormSection title="Invoice Terms" icon={<Calendar size={18} />}>
          <FormRow>
            <FormField id="due_date" label="Due Date" required error={errors.due_date?.message} hint="Payment deadline">
              <Input
                id="due_date"
                type="date"
                {...register('due_date')}
              />
            </FormField>
            <FormField id="discount_amount" label="Discount Amount" error={errors.discount_amount?.message} hint="Optional discount">
              <Input
                id="discount_amount"
                type="number"
                {...register('discount_amount')}
                placeholder="0.00"
              />
            </FormField>
          </FormRow>
          <FormField id="recurrence_rule" label="Recurrence" error={errors.recurrence_rule?.message} hint="Optional recurring schedule">
            <Select
              id="recurrence_rule"
              {...register('recurrence_rule')}
            >
              <option value="">One-time</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </Select>
            {watch('recurrence_rule') && (
              <div className="mt-2 text-xs text-gray-500 flex items-center gap-2">
                <RefreshCw size={12} />
                This invoice will be automatically generated on a recurring schedule
              </div>
            )}
          </FormField>
        </FormSection>

        {/* Line Items */}
        <FormSection title="Line Items" icon={<Package size={18} />}>
          <div className="space-y-3">
            {fields.map((item, index) => (
              <div key={item.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-700">Item {index + 1}</span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => remove(index)}
                    className="h-8 text-red-600 hover:text-red-700"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Product (Catalog)</label>
                    <ProductSearch
                      value={item.product_service_id || null}
                      onChange={(productId, product) => handleProductSelect(index, productId, product)}
                      placeholder="Search products..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Item Name <span style={{ color: '#ef4444' }}>*</span></label>
                    <Input
                      {...register(`line_items.${index}.item_name`)}
                      placeholder="e.g. Consulting Service"
                      className="h-9"
                    />
                    {(errors.line_items as any)?.[index]?.item_name && (
                      <p className="mt-1 text-xs text-red-600">{(errors.line_items as any)[index].item_name.message}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 mt-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Quantity <span style={{ color: '#ef4444' }}>*</span></label>
                    <Input type="number" {...register(`line_items.${index}.quantity`)} min="1" className="h-9" />
                    {(errors.line_items as any)?.[index]?.quantity && (
                      <p className="mt-1 text-xs text-red-600">{(errors.line_items as any)[index].quantity.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Unit Price <span style={{ color: '#ef4444' }}>*</span></label>
                    <Input type="number" {...register(`line_items.${index}.unit_price`)} min="0" step="0.01" className="h-9" />
                    {(errors.line_items as any)?.[index]?.unit_price && (
                      <p className="mt-1 text-xs text-red-600">{(errors.line_items as any)[index].unit_price.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Tax Rate</label>
                    <Input type="number" {...register(`line_items.${index}.tax_rate`)} min="0" max="1" step="0.01" placeholder="0.00" className="h-9" />
                  </div>
                </div>
              </div>
            ))}
            {(errors.line_items as any)?.message && (
              <p className="text-sm text-red-600 flex items-center gap-1">
                ⚠ {(errors.line_items as any).message}
              </p>
            )}
            <Button
              type="button"
              variant="secondary"
              onClick={() => append({ item_name: '', quantity: '1', unit_price: '0' })}
              className="w-full"
            >
              <Plus size={16} className="mr-2" /> Add Line Item
            </Button>
          </div>
        </FormSection>
      </form>
    </Dialog>
  );
}
