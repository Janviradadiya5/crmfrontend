import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormSection, FormField, FormRow } from '@/components/ui/ProfessionalForm';
import { EntitySelect } from '@/components/ui/EntitySelect';
import { useCreateCustomer, useUpdateCustomer } from '@/hooks/useCustomers';
import { useCompanies } from '@/hooks/useCompanies';
import { useUsers } from '@/hooks/useUsers';
import { customerSchema, type CustomerForm } from '@/lib/validations';
import type { CustomerResponse } from '@/types/customer';
import { User, Building2, ChevronDown, ChevronUp, MapPin, Phone, Mail, Briefcase } from 'lucide-react';

interface CustomerFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'create' | 'edit';
  initialData?: CustomerResponse;
}

export function CustomerFormDrawer({ isOpen, onClose, mode = 'create', initialData }: CustomerFormDrawerProps) {
  const { mutate: createCustomer, isPending: creating } = useCreateCustomer();
  const { mutate: updateCustomer, isPending: updating } = useUpdateCustomer(initialData?.id ?? '');
  const isPending = creating || updating;
  
  const { data: companiesData } = useCompanies({ limit: 500 });
  const { data: usersData } = useUsers();
  
  const companies = companiesData?.data ?? [];
  const users = usersData?.data ?? [];
  
  const [showAddress, setShowAddress] = useState(false);
  
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty, isValid },
    reset,
  } = useForm<CustomerForm>({
    resolver: zodResolver(customerSchema),
    mode: 'onChange',
    defaultValues: initialData ? {
      first_name: initialData.first_name,
      last_name: initialData.last_name ?? '',
      email: initialData.email ?? '',
      phone: initialData.phone ?? '',
      company_id: initialData.company_id ?? '',
      job_title: initialData.job_title ?? '',
      status: initialData.status,
      owner_id: initialData.owner_id ?? '',
      address: initialData.address ?? { street: '', city: '', state: '', zip: '', country: '' },
    } : {
      first_name: '',
      last_name: '',
      email: '',
      phone: '',
      company_id: '',
      job_title: '',
      status: 'Active',
      owner_id: '',
      address: { street: '', city: '', state: '', zip: '', country: '' },
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        first_name: initialData.first_name,
        last_name: initialData.last_name ?? '',
        email: initialData.email ?? '',
        phone: initialData.phone ?? '',
        company_id: initialData.company_id ?? '',
        job_title: initialData.job_title ?? '',
        status: initialData.status,
        owner_id: initialData.owner_id ?? '',
        address: initialData.address ?? { street: '', city: '', state: '', zip: '', country: '' },
      });
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: CustomerForm) => {
    // Convert empty strings to undefined for optional UUID fields
    const cleanedData = {
      ...data,
      company_id: data.company_id || undefined,
      owner_id: data.owner_id || undefined,
    };
    if (mode === 'edit' && initialData) {
      updateCustomer(
        { data: cleanedData, version: initialData.version },
        {
          onSuccess: () => {
            reset();
            onClose();
          }
        }
      );
    } else {
      createCustomer(cleanedData, {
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
      title={mode === 'edit' ? 'Edit Customer' : 'Add Customer'}
      subtitle="Fill in the details below to add or update customer information"
      icon={<User size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="customer-form"
            isLoading={isPending}
            loadingText="Saving..."
            disabled={!isValid}
          >
            {mode === 'edit' ? 'Save Changes' : 'Save Customer'}
          </Button>
        </div>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Personal Information */}
        <FormSection title="Personal Information" icon={<User size={14} />} variant="card">
          <FormRow>
            <FormField id="first_name" label="First Name" required error={errors.first_name?.message}>
              <Input 
                id="first_name"
                {...register('first_name')}
                placeholder="John"
              />
            </FormField>
            <FormField id="last_name" label="Last Name" required error={errors.last_name?.message}>
              <Input 
                id="last_name"
                {...register('last_name')}
                placeholder="Doe"
              />
            </FormField>
          </FormRow>
          <FormRow>
            <FormField id="email" label="Email" required error={errors.email?.message} hint="Required — primary contact email">
              <Input 
                id="email"
                type="email"
                {...register('email')}
                placeholder="john@example.com"
              />
            </FormField>
            <FormField id="phone" label="Phone" error={errors.phone?.message}>
              <Input 
                id="phone"
                type="tel"
                {...register('phone')}
                placeholder="+1 234 567 8900"
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Professional Information */}
        <FormSection title="Professional Information" icon={<Briefcase size={14} />} variant="card">
          <FormRow>
            <FormField id="job_title" label="Job Title" error={errors.job_title?.message}>
              <Input 
                id="job_title"
                {...register('job_title')}
                placeholder="Manager"
              />
            </FormField>
            <FormField id="status" label="Status" error={errors.status?.message}>
              <Select
                id="status"
                {...register('status')}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </Select>
            </FormField>
          </FormRow>
          <FormRow>
            <FormField id="company_id" label="Company" error={errors.company_id?.message} hint="Optional">
              <Controller
                name="company_id"
                control={control}
                render={({ field }) => (
                  <EntitySelect
                    value={field.value}
                    onChange={(val) => { field.onChange(val); }}
                    options={companies.map(c => ({ id: c.id, label: c.name }))}
                    placeholder="Select Company"
                  />
                )}
              />
            </FormField>
            <FormField id="owner_id" label="Owner" error={errors.owner_id?.message} hint="Optional">
              <Controller
                name="owner_id"
                control={control}
                render={({ field }) => (
                  <EntitySelect
                    value={field.value}
                    onChange={(val) => { field.onChange(val); }}
                    options={users.map(u => ({ id: u.id, label: `${u.first_name} ${u.last_name}` }))}
                    placeholder="Select Owner"
                  />
                )}
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Address Information */}
        <FormSection title="Address Information" icon={<MapPin size={14} />} variant="card">
          <button
            type="button"
            onClick={() => setShowAddress(!showAddress)}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 mb-4"
          >
            {showAddress ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {showAddress ? 'Hide' : 'Add'} Address
          </button>
          {showAddress && (
            <>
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
            </>
          )}
        </FormSection>
      </form>
    </Dialog>
  );
}
