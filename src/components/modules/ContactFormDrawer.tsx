import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { FormSection, FormField, FormRow } from '../ui/ProfessionalForm';
import { EntitySelect } from '../ui/EntitySelect';
import type { ContactCreate } from '@/types/contact';
import { contactSchema, type ContactForm } from '@/lib/validations';
import { useCompanies } from '@/hooks/useCompanies';
import { User, Mail, Phone, Building2, Briefcase, Star } from 'lucide-react';

interface ContactFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: ContactCreate) => void;
  initialData?: Partial<ContactForm>;
  lockCompany?: boolean;
}

export function ContactFormDrawer({ isOpen, onClose, onSubmit, initialData, lockCompany = false }: ContactFormDrawerProps) {
  const { data: companiesData } = useCompanies({ limit: 100 });
  const companies = companiesData?.data ?? [];
  const companyOptions = companies.map(c => ({ id: c.id, label: c.name }));

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
    reset,
  } = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    mode: 'onChange',
    defaultValues: {
      first_name: initialData?.first_name || '',
      last_name: initialData?.last_name || '',
      email: initialData?.email || '',
      phone: initialData?.phone || '',
      job_title: initialData?.job_title || '',
      company_id: initialData?.company_id || '',
      is_primary: initialData?.is_primary ?? false,
    },
  });

  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: ContactForm) => {
    // Convert empty strings to undefined for optional fields
    const cleanedData = {
      ...data,
      company_id: data.company_id || undefined,
    };
    onSubmit(cleanedData);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Contact' : 'New Contact'}
      subtitle="Fill in the details below to add or update contact information"
      icon={<User size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="contact-form" disabled={!isValid}>
            {initialData ? 'Save Changes' : 'Create Contact'}
          </Button>
        </div>
      }
    >
      <form id="contact-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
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
            <FormField id="email" label="Email" required error={errors.email?.message} hint="For communication">
              <Input
                id="email"
                type="email"
                {...register('email')}
                placeholder="john@example.com"
              />
            </FormField>
            <FormField id="phone" label="Phone" error={errors.phone?.message} hint="Optional contact number">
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
        <FormSection title="Professional Information" icon={<Briefcase size={18} />}>
          <FormRow>
            <FormField id="job_title" label="Job Title" error={errors.job_title?.message} hint="e.g., Sales Manager">
              <Input
                id="job_title"
                {...register('job_title')}
                placeholder="Job Title"
              />
            </FormField>
            <FormField id="company_id" label="Company" error={errors.company_id?.message} hint="Optional">
              <Controller
                name="company_id"
                control={control}
                render={({ field }) => (
                  <EntitySelect
                    value={field.value}
                    onChange={(val) => { field.onChange(val); }}
                    options={companyOptions}
                    placeholder="Select company"
                    disabled={lockCompany}
                  />
                )}
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Contact Settings */}
        <FormSection title="Contact Settings" icon={<Star size={18} />}>
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_primary"
              {...register('is_primary')}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="is_primary" className="text-sm text-gray-700">Mark as Primary Contact</label>
          </div>
        </FormSection>
      </form>
    </Dialog>
  );
}
