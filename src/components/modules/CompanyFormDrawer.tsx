import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormSection, FormField, FormRow } from '@/components/ui/ProfessionalForm';
import { useCreateCompany, useUpdateCompany } from '@/hooks/useCompanies';
import { companySchema, type CompanyForm } from '@/lib/validations';
import type { CompanyResponse } from '@/types/company';
import { Building2, Globe, Phone, MapPin, DollarSign } from 'lucide-react';
import { useCurrency } from '@/hooks/usePermission';

interface CompanyFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'create' | 'edit';
  initialData?: CompanyResponse;
  onSubmit?: (data: CompanyForm) => void;
}

export function CompanyFormDrawer({ isOpen, onClose, mode = 'create', initialData, onSubmit }: CompanyFormDrawerProps) {
  const { currencySymbol } = useCurrency();
  const { mutate: createCompany, isPending: creating } = useCreateCompany();
  const { mutate: updateCompany, isPending: updating } = useUpdateCompany(initialData?.id ?? '');
  const isPending = creating || updating;
  
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<CompanyForm>({
    resolver: zodResolver(companySchema),
    mode: 'onChange',
    defaultValues: initialData ? {
      name: initialData.name,
      industry: initialData.industry ?? '',
      website: initialData.website ?? '',
      email: initialData.email ?? '',
      phone: initialData.phone ?? '',
      annual_revenue: initialData.annual_revenue?.toString() ?? '',
      address: initialData.address ?? { street: '', city: '', state: '', zip: '', country: '' },
    } : {
      name: '',
      industry: '',
      website: '',
      email: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        zip: '',
        country: '',
      },
      annual_revenue: '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        name: initialData.name,
        industry: initialData.industry ?? '',
        website: initialData.website ?? '',
        email: initialData.email ?? '',
        phone: initialData.phone ?? '',
        annual_revenue: initialData.annual_revenue?.toString() ?? '',
        address: initialData.address ?? { street: '', city: '', state: '', zip: '', country: '' },
      });
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: CompanyForm) => {
    // Convert annual_revenue string to number for API
    const cleanedData: any = {
      ...data,
      annual_revenue: data.annual_revenue ? parseFloat(data.annual_revenue) : undefined,
    };
    if (onSubmit) {
      (onSubmit as any)(cleanedData);
      onClose();
      return;
    }
    
    if (mode === 'edit' && initialData) {
      updateCompany(
        { data: cleanedData, version: initialData.version },
        {
          onSuccess: () => {
            reset();
            onClose();
          }
        }
      );
    } else {
      createCompany(cleanedData, {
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
      title={mode === 'edit' ? 'Edit Company' : 'Add Company'}
      subtitle="Fill in the details below to add or update company information"
      icon={<Building2 size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="company-form"
            isLoading={isPending}
            loadingText="Saving..."
            disabled={!isValid}
          >
            {mode === 'edit' ? 'Save Changes' : 'Save Company'}
          </Button>
        </div>
      }
    >
      <form id="company-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Company Information */}
        <FormSection title="Company Information" icon={<Building2 size={18} />}>
          <FormField id="name" label="Company Name" required error={errors.name?.message}>
            <Input
              id="name"
              {...register('name')}
              placeholder="Acme Corporation"
            />
          </FormField>
          <FormField id="industry" label="Industry" required error={errors.industry?.message} hint="Select the company's primary industry">
            <Select
              id="industry"
              {...register('industry')}
            >
              <option value="">Select industry...</option>
              <option value="Technology">Technology</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Finance">Finance</option>
              <option value="Manufacturing">Manufacturing</option>
              <option value="Retail">Retail</option>
              <option value="Education">Education</option>
              <option value="Real Estate">Real Estate</option>
              <option value="Logistics">Logistics</option>
              <option value="Media">Media &amp; Entertainment</option>
              <option value="Consulting">Consulting</option>
              <option value="Construction">Construction</option>
              <option value="Energy">Energy</option>
              <option value="Other">Other</option>
            </Select>
          </FormField>
        </FormSection>

        {/* Contact Information */}
        <FormSection title="Contact Information" icon={<Phone size={18} />}>
          <FormRow>
            <FormField id="website" label="Website" error={errors.website?.message} hint="https://example.com">
              <Input
                id="website"
                type="url"
                {...register('website')}
                placeholder="https://"
              />
            </FormField>
            <FormField id="email" label="Email" error={errors.email?.message} hint="Contact email">
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="email@example.com"
              />
            </FormField>
          </FormRow>
          <FormField id="phone" label="Phone" error={errors.phone?.message}>
            <Input
              id="phone"
              type="tel"
              {...register('phone')}
              placeholder="+1 234 567 8900"
            />
          </FormField>
        </FormSection>

        {/* Address Information */}
        <FormSection title="Address Information" icon={<MapPin size={18} />}>
          <FormField id="address.street" label="Street Address" error={(errors.address as any)?.street?.message}>
            <Input
              id="address.street"
              {...register('address.street')}
              placeholder="123 Main Street"
            />
          </FormField>
          <FormRow>
            <FormField id="address.city" label="City" error={(errors.address as any)?.city?.message}>
              <Input
                id="address.city"
                {...register('address.city')}
                placeholder="New York"
              />
            </FormField>
            <FormField id="address.state" label="State/Province" error={(errors.address as any)?.state?.message}>
              <Input
                id="address.state"
                {...register('address.state')}
                placeholder="NY"
              />
            </FormField>
          </FormRow>
          <FormRow>
            <FormField id="address.zip" label="Postal Code" error={(errors.address as any)?.zip?.message}>
              <Input
                id="address.zip"
                {...register('address.zip')}
                placeholder="10001"
              />
            </FormField>
            <FormField id="address.country" label="Country" error={(errors.address as any)?.country?.message}>
              <Input
                id="address.country"
                {...register('address.country')}
                placeholder="United States"
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Financial Information */}
        <FormSection title="Financial Information" icon={<DollarSign size={18} />}>
          <FormField id="annual_revenue" label="Annual Revenue" error={errors.annual_revenue?.message} hint={`Optional, in ${currencySymbol}`}>
            <Input
              id="annual_revenue"
              type="number"
              {...register('annual_revenue')}
              placeholder="1000000"
            />
          </FormField>
        </FormSection>
      </form>
    </Dialog>
  );
}
