import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormSection, FormField, FormRow } from '@/components/ui/ProfessionalForm';
import { useCreateProduct } from '@/hooks/useProducts';
import { productsApi } from '@/api/products';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { ProductResponse } from '@/types/product';
import { Package, DollarSign, Percent } from 'lucide-react';
import { useCurrency } from '@/hooks/usePermission';

interface ProductFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'create' | 'edit';
  initialData?: ProductResponse;
  onSubmit?: (data: any) => void;
}

const PRODUCT_TYPES = ['Product', 'Service'];
const CATEGORIES = ['Software', 'Hardware', 'Consulting', 'Support', 'Training'];

export function ProductFormDrawer({ isOpen, onClose, mode = 'create', initialData, onSubmit }: ProductFormDrawerProps) {
  const { currencySymbol } = useCurrency();
  const { mutate: createProduct, isPending: creating } = useCreateProduct();
  const queryClient = useQueryClient();
  const [isUpdating, setIsUpdating] = useState(false);
  const isPending = creating || isUpdating;
  
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isValid },
    reset,
    watch,
  } = useForm({
    mode: 'onChange',
    defaultValues: initialData ? {
      name: initialData.name,
      sku: initialData.sku ?? '',
      type: initialData.type ?? 'Product',
      category: initialData.category ?? '',
      description: initialData.description ?? '',
      unit_price: initialData.unit_price ?? '',
      tax_rate: initialData.tax_rate ?? '',
      is_active: initialData.is_active ?? true,
    } : {
      name: '',
      sku: '',
      type: 'Product',
      category: '',
      description: '',
      unit_price: '',
      tax_rate: '',
      is_active: true,
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name,
        sku: initialData.sku ?? '',
        type: initialData.type ?? 'Product',
        category: initialData.category ?? '',
        description: initialData.description ?? '',
        unit_price: initialData.unit_price ?? '',
        tax_rate: initialData.tax_rate ?? '',
        is_active: initialData.is_active ?? true,
      });
    }
  }, [initialData, reset]);

  const handleSubmitForm = async (data: any) => {
    const payload = {
      ...data,
      unit_price: parseFloat(data.unit_price) || 0,
      tax_rate: parseFloat(data.tax_rate) || 0,
    };

    if (onSubmit) {
      onSubmit(payload);
      onClose();
      return;
    }
    
    if (mode === 'edit' && initialData) {
      try {
        setIsUpdating(true);
        await productsApi.update(initialData.id, payload, initialData.version);
        queryClient.invalidateQueries({ queryKey: ['products'] });
        toast.success('Product updated successfully');
        reset();
        onClose();
      } catch (error: any) {
        if (error.response?.status === 409) {
          toast.error('Conflict: This record was changed by someone else. Please refresh.');
        } else {
          toast.error(error.response?.data?.message || 'Failed to update product');
        }
      } finally {
        setIsUpdating(false);
      }
    } else {
      createProduct(payload, {
        onSuccess: () => {
          reset();
          onClose();
        }
      });
    }
  };

  return (
    <Dialog 
      isOpen={isOpen} 
      onClose={onClose} 
      title={mode === 'edit' ? 'Edit Product' : 'New Product'}
      subtitle="Fill in the details below to add or update product information"
      icon={<Package size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="product-form"
            isLoading={isPending}
            loadingText="Saving..."
            disabled={!isDirty || !isValid}
          >
            {mode === 'edit' ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      }
    >
      <form id="product-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <FormSection title="Product Information" icon={<Package size={18} />}>
            <FormRow>
              <FormField
                id="name"
                label="Name"
                required
                error={errors.name?.message}
              >
                <Input
                  {...register('name', { required: 'Name is required' })}
                  placeholder="Product name"
                />
              </FormField>
              <FormField
                id="sku"
                label="SKU"
                error={errors.sku?.message}
              >
                <Input
                  {...register('sku')}
                  placeholder="SKU-001"
                />
              </FormField>
            </FormRow>

            <FormRow>
              <FormField
                id="type"
                label="Type"
                error={errors.type?.message}
              >
                <Select {...register('type')}>
                  {PRODUCT_TYPES.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </Select>
              </FormField>
              <FormField
                id="category"
                label="Category"
                error={errors.category?.message}
              >
                <Select {...register('category')}>
                  <option value="">Select category...</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Select>
              </FormField>
            </FormRow>

            <FormField
              id="description"
              label="Description"
              error={errors.description?.message}
            >
              <textarea
                {...register('description')}
                placeholder="Product description..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  fontSize: 14,
                  resize: 'vertical',
                }}
              />
            </FormField>
          </FormSection>

        <FormSection title="Pricing" icon={<DollarSign size={18} />}>
            <FormRow>
              <FormField
                id="unit_price"
                label="Unit Price"
                required
                error={errors.unit_price?.message}
                hint={`Price in ${currencySymbol}`}
              >
                <Input
                  type="number"
                  step="0.01"
                  {...register('unit_price', { 
                    required: 'Unit price is required',
                    min: { value: 0, message: 'Price must be positive' }
                  })}
                  placeholder="0.00"
                />
              </FormField>
              <FormField
                id="tax_rate"
                label="Tax Rate %"
                error={errors.tax_rate?.message}
                hint="0-100"
              >
                <Input
                  type="number"
                  step="0.01"
                  {...register('tax_rate', { 
                    min: { value: 0, message: 'Tax rate must be positive' },
                    max: { value: 100, message: 'Tax rate cannot exceed 100' }
                  })}
                  placeholder="0"
                />
              </FormField>
            </FormRow>
          </FormSection>

        <FormSection title="Status" icon={<Package size={18} />}>
            <FormField
              id="is_active"
              label="Active Status"
              error={errors.is_active?.message}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  {...register('is_active')}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="is_active" className="text-sm text-gray-700">
                  This product is active and available for use
                </label>
              </div>
            </FormField>
          </FormSection>
      </form>
    </Dialog>
  );
}
