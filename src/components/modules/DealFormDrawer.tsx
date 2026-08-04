import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '../ui/Dialog';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { FormSection, FormField, FormRow } from '../ui/ProfessionalForm';
import { EntitySelect } from '../ui/EntitySelect';
import type { DealCreate, DealStage } from '@/types/deal';
import { dealSchema, type DealForm } from '@/lib/validations';
import { DollarSign, Target, Calendar, User, Building2 } from 'lucide-react';
import { useCustomers } from '@/hooks/useCustomers';
import { useCompanies } from '@/hooks/useCompanies';
import { useUsers } from '@/hooks/useUsers';
import { useCurrency } from '@/hooks/usePermission';

interface DealFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DealCreate) => void;
  initialData?: Partial<DealForm>;
}

export function DealFormDrawer({ isOpen, onClose, onSubmit, initialData }: DealFormDrawerProps) {
  const { currencySymbol } = useCurrency();
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: companiesData } = useCompanies({ limit: 100 });
  const { data: usersData } = useUsers();

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isValid },
    reset,
  } = useForm<DealForm>({
    resolver: zodResolver(dealSchema),
    mode: 'onChange',
    defaultValues: {
      name: initialData?.name || '',
      amount: initialData?.amount?.toString() || '',
      stage: initialData?.stage || 'New',
      probability: initialData?.probability?.toString() || '',
      expected_close_date: initialData?.expected_close_date || '',
      customer_id: initialData?.customer_id || '',
      company_id: initialData?.company_id || '',
      owner_id: initialData?.owner_id || '',
      lost_reason: initialData?.lost_reason || '',
    },
  });

  useEffect(() => {
    if (initialData) {
      reset(initialData);
    }
  }, [initialData, reset]);

  const handleSubmitForm = (data: DealForm) => {
    const submitData: any = {
      name: data.name,
      amount: data.amount ? parseFloat(data.amount) : undefined,
      stage: data.stage as DealStage,
      probability: data.probability ? parseInt(data.probability) : undefined,
      expected_close_date: data.expected_close_date || undefined,
      customer_id: data.customer_id || undefined,
      company_id: data.company_id || undefined,
      owner_id: data.owner_id || undefined,
      lost_reason: data.stage === 'Lost' ? (data.lost_reason as any) : undefined,
    };
    onSubmit(submitData);
    onClose();
  };

  const stage = watch('stage');

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Deal' : 'New Deal'}
      subtitle="Fill in the details below to create or update a deal"
      icon={<Target size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="deal-form" disabled={!isValid}>
            {initialData ? 'Save Changes' : 'Create Deal'}
          </Button>
        </div>
      }
    >
      <form id="deal-form" onSubmit={handleSubmit(handleSubmitForm)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Deal Information */}
        <FormSection title="Deal Information" icon={<Target size={18} />}>
          <FormField id="name" label="Deal Name" required error={errors.name?.message} hint="e.g., Enterprise Software License">
            <Input
              id="name"
              {...register('name')}
              placeholder="Enterprise Software License"
            />
          </FormField>
          <FormRow>
            <FormField id="amount" label="Amount" required error={errors.amount?.message} hint={`Deal value in ${currencySymbol} (required for pipeline forecasting)`}>
              <Input
                id="amount"
                type="number"
                {...register('amount')}
                placeholder="10000"
              />
            </FormField>
            <FormField id="probability" label="Probability" error={errors.probability?.message} hint="0-100%">
              <Input
                id="probability"
                type="number"
                min="0"
                max="100"
                {...register('probability')}
                placeholder="50"
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Deal Status */}
        <FormSection title="Deal Status" icon={<DollarSign size={18} />}>
          <FormRow>
            <FormField id="stage" label="Stage" required error={errors.stage?.message}>
              <Select
                id="stage"
                {...register('stage')}
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Proposal">Proposal</option>
                <option value="Negotiation">Negotiation</option>
                <option value="Won">Won</option>
                <option value="Lost">Lost</option>
              </Select>
            </FormField>
            <FormField id="expected_close_date" label="Expected Close Date" required error={errors.expected_close_date?.message}>
              <Input
                id="expected_close_date"
                type="date"
                {...register('expected_close_date')}
              />
            </FormField>
          </FormRow>
        </FormSection>

        {/* Relationships */}
        <FormSection title="Relationships" icon={<Building2 size={18} />}>
          <FormRow>
            <FormField id="customer_id" label="Customer" error={errors.customer_id?.message} hint="Link to existing customer">
              <Controller
                name="customer_id"
                control={control}
                render={({ field }) => (
                  <EntitySelect
                    value={field.value}
                    onChange={field.onChange}
                    options={(customersData?.data ?? []).map(c => ({ id: c.id, label: `${c.first_name} ${c.last_name ?? ''}` }))}
                    placeholder="Search customer (optional)"
                  />
                )}
              />
            </FormField>
            <FormField id="company_id" label="Company" required error={errors.company_id?.message} hint="Required — link to existing company">
              <Controller
                name="company_id"
                control={control}
                render={({ field }) => (
                  <EntitySelect
                    value={field.value}
                    onChange={field.onChange}
                    options={(companiesData?.data ?? []).map(c => ({ id: c.id, label: c.name }))}
                    placeholder="Search company (optional)"
                  />
                )}
              />
            </FormField>
          </FormRow>
          <FormField id="owner_id" label="Owner" error={errors.owner_id?.message} hint="Assign deal owner">
            <Controller
              name="owner_id"
              control={control}
              render={({ field }) => (
                <EntitySelect
                  value={field.value}
                  onChange={field.onChange}
                  options={(usersData?.data ?? []).map(u => ({ id: u.id, label: `${u.first_name} ${u.last_name}` }))}
                  placeholder="Assign owner (optional)"
                />
              )}
            />
          </FormField>
        </FormSection>

        {/* Lost Reason - only shows when stage is Lost */}
        {stage === 'Lost' && (
          <FormSection title="Lost Reason" icon={<Target size={18} />}>
            <FormField id="lost_reason" label="Reason for Loss" required error={errors.lost_reason?.message} hint="Select the reason for losing this deal">
              <Select
                id="lost_reason"
                {...register('lost_reason')}
              >
                <option value="">Select reason...</option>
                <option value="Price">Price</option>
                <option value="Competitor">Competitor</option>
                <option value="No Budget">No Budget</option>
                <option value="Timing">Timing</option>
                <option value="Lost Interest">Lost Interest</option>
                <option value="Other">Other</option>
              </Select>
            </FormField>
          </FormSection>
        )}
      </form>
    </Dialog>
  );
}
