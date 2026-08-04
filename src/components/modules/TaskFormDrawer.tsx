import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog } from '@/components/ui/Dialog';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Button } from '@/components/ui/Button';
import { EntitySelect } from '@/components/ui/EntitySelect';
import { FormSection, FormField, FormRow } from '@/components/ui/ProfessionalForm';
import { useCreateTask, useUpdateTask } from '@/hooks/useTasks';
import { useUsers } from '@/hooks/useUsers';
import { useLeads } from '@/hooks/useLeads';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import type { TaskResponse } from '@/types/task';
import { taskSchema, type TaskForm } from '@/lib/validations';
import { CheckCircle, User, AlertCircle, Link2, Repeat } from 'lucide-react';

interface TaskFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'create' | 'edit';
  initialData?: TaskResponse;
  lockRelation?: { related_to_type: string; related_to_id: string };
  parentTaskId?: string;
}

function toDateInputValue(dateString: string | null | undefined) {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function TaskFormDrawer({ isOpen, onClose, mode = 'create', initialData, lockRelation, parentTaskId }: TaskFormDrawerProps) {
  const { mutate: createTask, isPending: creating } = useCreateTask();
  const { mutate: updateTask, isPending: updating } = useUpdateTask(initialData?.id ?? '');
  const isPending = creating || updating;

  // Load dropdown data
  const { data: usersData } = useUsers({ limit: 200 });
  const { data: leadsData } = useLeads({ limit: 200 });
  const { data: customersData } = useCustomers({ limit: 200 });
  const { data: dealsData } = useDeals({ limit: 200 });

  const users = (usersData?.data ?? []).map(u => ({ id: u.id, label: `${u.first_name} ${u.last_name}` }));
  const leads = (leadsData?.data ?? []).map(l => ({ id: l.id, label: `${l.first_name} ${l.last_name ?? ''}`.trim() }));
  const customers = (customersData?.data ?? []).map(c => ({ id: c.id, label: `${c.first_name} ${c.last_name ?? ''}`.trim() }));
  const deals = (dealsData?.data ?? []).map(d => ({ id: d.id, label: d.name }));

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty, isValid },
    reset,
    setValue,
    watch,
  } = useForm<TaskForm>({
    resolver: zodResolver(taskSchema),
    mode: 'onChange',
    defaultValues: {
      title: initialData?.title ?? '',
      description: initialData?.description ?? '',
      due_date: toDateInputValue(initialData?.due_date),
      priority: initialData?.priority ?? 'Medium',
      status: initialData?.status ?? 'Pending',
      assigned_to: initialData?.assigned_to ?? '',
      related_to_type: (initialData?.related_to_type ?? undefined) as any,
      related_to_id: initialData?.related_to_id ?? '',
      recurrence_rule: initialData?.recurrence_rule ?? '',
    },
  });

  const relatedToType = watch('related_to_type');

  // Compute related-to options based on selected type
  const relatedOptions: { id: string; label: string }[] = (() => {
    switch (relatedToType) {
      case 'Lead': return leads;
      case 'Customer': return customers;
      case 'Deal': return deals;
      default: return [];
    }
  })();

  useEffect(() => {
    if (lockRelation) {
      setValue('related_to_type', lockRelation.related_to_type as any);
      setValue('related_to_id', lockRelation.related_to_id);
    }
  }, [lockRelation, setValue]);

  useEffect(() => {
    if (initialData) {
      reset({
        title: initialData.title,
        description: initialData.description ?? '',
        due_date: toDateInputValue(initialData.due_date),
        priority: initialData.priority ?? 'Medium',
        status: initialData.status ?? 'Pending',
        assigned_to: initialData.assigned_to ?? '',
        related_to_type: (initialData.related_to_type ?? undefined) as any,
        related_to_id: initialData.related_to_id ?? '',
        recurrence_rule: initialData.recurrence_rule ?? '',
      });
    } else {
      reset({
        title: '',
        description: '',
        due_date: '',
        priority: 'Medium',
        status: 'Pending',
        assigned_to: '',
        related_to_type: undefined as any,
        related_to_id: '',
        recurrence_rule: '',
      });
    }
  }, [initialData, reset]);

  const onSubmit = (data: TaskForm) => {
    const submitData = {
      // Ensure required scalar fields are always present for the API
      title: data.title ?? '',
      ...data,
      related_to_type: data.related_to_type ? (data.related_to_type as any) : undefined,
      related_to_id: data.related_to_id?.trim() ? data.related_to_id.trim() : undefined,
      assigned_to: data.assigned_to?.trim() ? data.assigned_to.trim() : undefined,
      recurrence_rule: data.recurrence_rule ? (data.recurrence_rule as any) : undefined,
      parent_task_id: parentTaskId || undefined,
    };

    if (mode === 'edit' && initialData) {
      updateTask(
        { data: submitData, version: initialData.version },
        {
          onSuccess: () => {
            reset();
            onClose();
          },
        },
      );
      return;
    }

    createTask(submitData, {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'edit' ? 'Edit Task' : parentTaskId ? 'Add Subtask' : 'Add Task'}
      subtitle="Fill in the details below to create or update a task"
      icon={<CheckCircle size={20} />}
      maxWidth="2xl"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="task-form"
            isLoading={isPending}
            loadingText="Saving..."
            disabled={!isValid}
          >
            {mode === 'edit' ? 'Save Changes' : 'Save Task'}
          </Button>
        </div>
      }
    >
      <form id="task-form" onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <FormSection title="Task Information" icon={<CheckCircle size={18} />}>
          <FormField id="title" label="Title" required error={errors.title?.message}>
            <Input
              id="title"
              {...register('title')}
              placeholder="e.g. Follow up with client about proposal"
            />
          </FormField>
          <FormField id="description" label="Description" error={errors.description?.message} hint="Add any relevant notes or details">
            <Textarea
              id="description"
              {...register('description')}
              placeholder="Task description..."
            />
          </FormField>
        </FormSection>

        <FormSection title="Task Status" icon={<AlertCircle size={18} />}>
          <FormRow>
            <FormField id="status" label="Status" required error={errors.status?.message}>
              <Select
                id="status"
                {...register('status')}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </Select>
            </FormField>
            <FormField id="priority" label="Priority" error={errors.priority?.message}>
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
          </FormRow>
        </FormSection>

        <FormSection title="Task Assignment" icon={<User size={18} />}>
          <FormRow>
            <FormField id="due_date" label="Due Date" required error={errors.due_date?.message}>
              <Input
                id="due_date"
                type="date"
                {...register('due_date')}
              />
            </FormField>
            <FormField id="assigned_to" label="Assigned To" required error={errors.assigned_to?.message}>
              <EntitySelect
                value={watch('assigned_to')}
                onChange={(val) => setValue('assigned_to', val, { shouldValidate: true })}
                options={users}
                placeholder="Select team member..."
              />
            </FormField>
          </FormRow>
        </FormSection>

        <FormSection title="Recurrence" icon={<Repeat size={18} />}>
          <FormField id="recurrence_rule" label="Recurrence" error={errors.recurrence_rule?.message}>
            <Select id="recurrence_rule" {...register('recurrence_rule')}>
              <option value="">None</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
              <option value="Monthly">Monthly</option>
            </Select>
          </FormField>
        </FormSection>

        <FormSection title="Related To" icon={<Link2 size={18} />}>
          {lockRelation ? (
            <div style={{ padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: '#f9fafb' }}>
              <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Linked to</div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827' }}>
                {lockRelation.related_to_type} ({lockRelation.related_to_id.slice(0, 8)}...)
              </div>
            </div>
          ) : (
            <FormRow>
              <FormField id="related_to_type" label="Type" required error={errors.related_to_type?.message}>
                <Select
                  id="related_to_type"
                  {...register('related_to_type')}
                  onChange={(e) => {
                    setValue('related_to_type', e.target.value as any, { shouldValidate: true });
                    setValue('related_to_id', ''); // Reset when type changes
                  }}
                >
                  <option value="">Select a type...</option>
                  <option value="Lead">Lead</option>
                  <option value="Customer">Customer</option>
                  <option value="Deal">Deal</option>
                  <option value="Ticket">Ticket</option>
                </Select>
              </FormField>
              <FormField id="related_to_id" label="Record" required error={errors.related_to_id?.message}>
                {(relatedToType as string) && (relatedToType as string) !== '' ? (
                  <EntitySelect
                    value={watch('related_to_id')}
                    onChange={(val) => setValue('related_to_id', val, { shouldValidate: true })}
                    options={relatedOptions}
                    placeholder={`Select ${relatedToType}...`}
                    disabled={!relatedToType}
                  />
                ) : (
                  <div style={{ height: 40, display: 'flex', alignItems: 'center', color: '#9ca3af', fontSize: 13, paddingLeft: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: '#f9fafb' }}>
                    Select a type first
                  </div>
                )}
              </FormField>
            </FormRow>
          )}
        </FormSection>
      </form>
    </Dialog>
  );
}
