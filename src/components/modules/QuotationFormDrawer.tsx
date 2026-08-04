import { useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { EntitySelect } from '../ui/EntitySelect';
import { FormSection, FormField, FormRow } from '../ui/ProfessionalForm';
import { ProductSearch } from './ProductSearch';
import type { QuotationCreate } from '@/types/quotation';
import { quotationSchema, type QuotationForm } from '@/lib/validations';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import type { ProductResponse } from '@/types/product';
import { FileText, Calendar, Package, Plus, Trash2 } from 'lucide-react';

interface QuotationFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: QuotationCreate) => void;
  initialData?: Partial<QuotationForm>;
}

export function QuotationFormDrawer({ isOpen, onClose, onSubmit, initialData }: QuotationFormDrawerProps) {
  const { data: customersData } = useCustomers({ limit: 200 });
  const { data: dealsData } = useDeals({ limit: 200 });

  const customers = (customersData?.data ?? []).map(c => ({ id: c.id, label: `${c.first_name} ${c.last_name ?? ''}`.trim() }));
  const deals = (dealsData?.data ?? []).map(d => ({ id: d.id, label: d.name }));

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    control,
    watch,
    setValue,
  } = useForm<QuotationForm>({
    resolver: zodResolver(quotationSchema),
    mode: 'onChange',
    defaultValues: {
      customer_id: initialData?.customer_id || '',
      deal_id: initialData?.deal_id || '',
      valid_until: initialData?.valid_until || '',
      discount_amount: initialData?.discount_amount?.toString() || '',
      line_items: initialData?.line_items || [{ quantity: '1', unit_price: '0' }],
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
      const mappedData = {
        customer_id: initialData.customer_id || '',
        deal_id: initialData.deal_id || '',
        valid_until: initialData.valid_until || '',
        discount_amount: initialData.discount_amount?.toString() || '',
        line_items: initialData.line_items?.map((li: any) => ({
          product_service_id: li.product_service_id || undefined,
          item_name: li.item_name_snapshot || li.item_name || '',
          quantity: li.quantity?.toString() || '1',
          unit_price: li.unit_price_snapshot?.toString() || li.unit_price?.toString() || '0',
        })) || [{ quantity: '1', unit_price: '0', item_name: '' }],
      };
      reset(mappedData);
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: QuotationForm) => {
    const submitData: QuotationCreate = {
      customer_id: data.customer_id,
      deal_id: data.deal_id || undefined,
      valid_until: data.valid_until,
      discount_amount: data.discount_amount ? parseFloat(data.discount_amount) : undefined,
      line_items: data.line_items && data.line_items.length > 0
        ? data.line_items.map(item => ({
            product_service_id: item.product_service_id || undefined,
            item_name: item.item_name,
            quantity: item.quantity ? parseFloat(item.quantity) : 1,
            unit_price: item.unit_price ? parseFloat(item.unit_price) : 0,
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
      title={initialData ? 'Edit Quotation' : 'New Quotation'}
      subtitle="Fill in the details below to create or update a quotation"
      icon={<FileText size={20} />}
      maxWidth="3xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="quotation-form" disabled={!isValid}>
            {initialData ? 'Save Changes' : 'Create Quotation'}
          </Button>
        </div>
      }
    >
      <form id="quotation-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Quotation Details */}
        <FormSection title="Quotation Details" icon={<FileText size={18} />}>
          <FormField id="customer_id" label="Customer" required error={errors.customer_id?.message} hint="Select the customer this quotation is for">
            <EntitySelect
              value={watch('customer_id')}
              onChange={(val) => setValue('customer_id', val, { shouldValidate: true })}
              options={customers}
              placeholder="Select customer..."
            />
          </FormField>
          <FormField id="deal_id" label="Related Deal" error={errors.deal_id?.message} hint="Optional — link this quotation to a deal">
            <EntitySelect
              value={watch('deal_id')}
              onChange={(val) => setValue('deal_id', val, { shouldValidate: true })}
              options={deals}
              placeholder="Select deal (optional)..."
            />
          </FormField>
        </FormSection>

        {/* Quotation Terms */}
        <FormSection title="Quotation Terms" icon={<Calendar size={18} />}>
          <FormRow>
            <FormField id="valid_until" label="Valid Until" required error={errors.valid_until?.message} hint="Quotation expiration date">
              <Input
                id="valid_until"
                type="date"
                {...register('valid_until')}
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
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Quantity</label>
                    <Input
                      type="number"
                      {...register(`line_items.${index}.quantity`)}
                      min="1"
                      className="h-9"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Unit Price</label>
                    <Input
                      type="number"
                      {...register(`line_items.${index}.unit_price`)}
                      min="0"
                      step="0.01"
                      className="h-9"
                    />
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
