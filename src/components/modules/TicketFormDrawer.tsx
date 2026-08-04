import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { EntitySelect } from '@/components/ui/EntitySelect';
import { FormSection, FormField, FormRow } from '@/components/ui/ProfessionalForm';
import { CannedResponsePicker } from '@/components/common/CannedResponsePicker';
import { useCreateTicket } from '@/hooks/useTickets';
import { useCustomers } from '@/hooks/useCustomers';
import { useUsers } from '@/hooks/useUsers';
import { ticketSchema, type TicketForm } from '@/lib/validations';
import type { CannedResponseResponse } from '@/api/canned-responses';
import { MessageSquare, AlertTriangle } from 'lucide-react';

interface TicketFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function TicketFormDrawer({ isOpen, onClose }: TicketFormDrawerProps) {
  const { mutate: createTicket, isPending } = useCreateTicket();
  const [showCannedPicker, setShowCannedPicker] = useState(false);
  const { data: customersData } = useCustomers({ skip: 0, limit: 200 });
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });

  const customers = customersData?.data ?? [];
  const users = usersData?.data ?? [];

  const customerOptions = customers.map(c => ({
    id: c.id,
    label: `${c.first_name} ${c.last_name ?? ''}`.trim(),
  }));

  const userOptions = users.map(u => ({
    id: u.id,
    label: `${u.first_name} ${u.last_name ?? ''}`.trim(),
  }));

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    setValue,
    watch,
  } = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema),
    mode: 'onChange',
    defaultValues: {
      subject: '',
      description: '',
      priority: 'Medium',
      status: 'Open',
      assigned_to: '',
      customer_id: '',
    },
  });

  const onSubmit = (data: TicketForm) => {
    // Convert empty strings to undefined for optional UUID fields only
    const cleanedData: any = {
      ...data,
      customer_id: data.customer_id || undefined,
      assigned_to: data.assigned_to || undefined,
    };
    createTicket(cleanedData, {
      onSuccess: () => {
        reset();
        onClose();
      }
    });
  };

  const handleSelectCannedResponse = (response: CannedResponseResponse) => {
    setValue('subject', response.subject);
    setValue('description', response.body);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Create Support Ticket"
      subtitle="Fill in the details below to create a new support ticket"
      icon={<MessageSquare size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="ticket-form"
            isLoading={isPending}
            loadingText="Creating..."
            disabled={!isValid}
          >
            Create Ticket
          </Button>
        </div>
      }
    >
      <form id="ticket-form" onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Ticket Information */}
        <FormSection title="Ticket Information" icon={<MessageSquare size={18} />}>
          <FormField id="subject" label="Subject" required error={errors.subject?.message}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-700 font-medium">Subject</span>
              <button
                type="button"
                onClick={() => setShowCannedPicker(true)}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Use Canned Response
              </button>
            </div>
            <Input
              {...register('subject')}
              placeholder="Brief description of the issue"
            />
          </FormField>
          <FormField id="description" label="Description" required error={errors.description?.message} hint="Detailed description of the issue">
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Describe the issue in detail..."
            />
          </FormField>
        </FormSection>

        {/* Ticket Priority */}
        <FormSection title="Ticket Priority" icon={<AlertTriangle size={18} />}>
          <FormRow>
            <FormField id="priority" label="Priority" required error={errors.priority?.message} hint="Select urgency level">
              <Select
                id="priority"
                {...register('priority')}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </Select>
            </FormField>
            <FormField id="customer_id" label="Customer" required error={errors.customer_id?.message} hint="Customer this ticket belongs to">
              <EntitySelect
                value={watch('customer_id')}
                onChange={(val) => setValue('customer_id', val, { shouldValidate: true })}
                options={customerOptions}
                placeholder="Select customer..."
              />
            </FormField>
          </FormRow>
          <FormRow>
            <FormField id="assigned_to" label="Assigned To" error={errors.assigned_to?.message} hint="Assign to staff member">
              <EntitySelect
                value={watch('assigned_to')}
                onChange={(val) => setValue('assigned_to', val)}
                options={userOptions}
                placeholder="Select staff member..."
              />
            </FormField>
            <FormField id="status" label="Status" required error={errors.status?.message} hint="Current ticket status">
              <Select
                id="status"
                {...register('status')}
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </Select>
            </FormField>
          </FormRow>
        </FormSection>
      </form>
      {showCannedPicker && (
        <CannedResponsePicker
          onSelect={handleSelectCannedResponse}
          onClose={() => setShowCannedPicker(false)}
        />
      )}
    </Dialog>
  );
}
