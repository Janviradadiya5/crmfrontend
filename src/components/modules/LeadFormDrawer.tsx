import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { EntitySelect } from '../ui/EntitySelect';
import { Button } from '../ui/Button';
import { FormSection, FormField, FormRow, FormActions } from '../ui/ProfessionalForm';
import { leadSchema, type LeadForm } from '@/lib/validations';
import { useUsers } from '@/hooks/useUsers';
import { User, Building, Mail, Phone, Target, TrendingUp } from 'lucide-react';

interface LeadFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: LeadForm) => void;
  initialData?: Partial<LeadForm>;
  isSubmitting?: boolean;
}

export function LeadFormDrawer({ isOpen, onClose, onSubmit, initialData, isSubmitting = false }: LeadFormDrawerProps) {
  const { data: usersData } = useUsers();
  const users = usersData?.data ?? [];

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isDirty, isValid },
    reset,
    watch,
  } = useForm<LeadForm>({
    resolver: zodResolver(leadSchema),
    mode: 'onChange',
    defaultValues: {
      first_name: initialData?.first_name || '',
      last_name: initialData?.last_name || '',
      email: initialData?.email || '',
      phone: initialData?.phone || '',
      company_name: (initialData as any)?.company_name || (initialData as any)?.company || '',
      source: initialData?.source || '',
      status: initialData?.status || 'New',
      title: initialData?.title || '',
      score: initialData?.score || 50,
      owner_id: initialData?.owner_id || '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        ...initialData,
        company_name: (initialData as any).company_name ?? (initialData as any).company ?? '',
      });
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: LeadForm) => {
    console.log('Form submitted with data:', data);
    // Convert empty strings to undefined for optional UUID fields
    const cleanedData = {
      ...data,
      owner_id: data.owner_id || undefined,
    };
    onSubmit(cleanedData);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Lead' : 'Create New Lead'}
      subtitle="Fill in the details below to add a new lead to your pipeline"
      icon={<User size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="lead-form"
            isLoading={isSubmitting}
            loadingText="Saving..."
            disabled={!isValid}
          >
            {initialData ? 'Save Changes' : 'Create Lead'}
          </Button>
        </div>
      }
    >
      <form id="lead-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Personal Information */}
        <FormSection title="Personal Information" icon={<User size={18} />}>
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
        </FormSection>

        {/* Contact Information */}
        <FormSection title="Contact Information" icon={<Mail size={18} />}>
          <FormRow>
            <FormField id="email" label="Email" required={!watch('phone')} error={errors.email?.message} hint="Required if no phone number">
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="john@example.com"
              />
            </FormField>
            <FormField id="phone" label="Phone" required={!watch('email')} error={errors.phone?.message} hint="Required if no email address">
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
        <FormSection title="Professional Information" icon={<Building size={18} />}>
          <FormRow>
            <FormField id="company_name" label="Company" error={errors.company_name?.message} hint="Optional (for B2B leads)">
              <Input
                id="company_name"
                {...register('company_name')}
                placeholder="Company name"
              />
            </FormField>
            <FormField id="title" label="Job Title" error={errors.title?.message}>
              <Input
                id="title"
                {...register('title')}
                placeholder="Job title"
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Lead Details */}
        <FormSection title="Lead Details" icon={<Target size={18} />}>
          <FormRow>
            <FormField id="source" label="Source" required error={errors.source?.message}>
              <Select
                id="source"
                {...register('source')}
              >
                <option value="">Select Source</option>
                <option value="Website">Website</option>
                <option value="Referral">Referral</option>
                <option value="LinkedIn">LinkedIn</option>
                <option value="Ads">Ads</option>
                <option value="Cold Call">Cold Call</option>
                <option value="Other">Other</option>
              </Select>
            </FormField>
            <FormField id="status" label="Status" error={errors.status?.message}>
              <Select
                id="status"
                {...register('status')}
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Lost">Lost</option>
              </Select>
            </FormField>
          </FormRow>
        </FormSection>

        {/* Scoring & Assignment */}
        <FormSection title="Scoring & Assignment" icon={<TrendingUp size={18} />}>
          <FormRow>
            <FormField id="score" label="Lead Score" error={errors.score?.message} hint="0-100, higher = more qualified">
              <Input
                id="score"
                type="number"
                {...register('score', { valueAsNumber: true })}
                min={0}
                max={100}
              />
            </FormField>
            <FormField id="owner_id" label="Assign Owner" error={errors.owner_id?.message}>
              <Controller
                name="owner_id"
                control={control}
                render={({ field }) => (
                  <EntitySelect
                    value={field.value}
                    onChange={(val) => { field.onChange(val); }}
                    options={users.map(u => ({ id: u.id, label: `${u.first_name} ${u.last_name}` }))}
                    placeholder="Assign owner..."
                  />
                )}
              />
            </FormField>
          </FormRow>
        </FormSection>
      </form>
    </Dialog>
  );
}
