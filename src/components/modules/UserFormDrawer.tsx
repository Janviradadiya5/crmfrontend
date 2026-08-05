import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormSection, FormField } from '@/components/ui/ProfessionalForm';
import { useInviteUser, useUpdateUser } from '@/hooks/useUsers';
import { useRoles } from '@/hooks/useRoles';
import { userInviteSchema, userUpdateSchema, type UserInviteForm, type UserUpdateForm } from '@/lib/validations';
import { UserPlus, Edit } from 'lucide-react';
import type { UserResponse } from '@/types/user';

interface UserFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'invite' | 'edit';
  initialData?: UserResponse;
}

export function UserFormDrawer({ isOpen, onClose, mode = 'invite', initialData }: UserFormDrawerProps) {
  const { mutate: inviteUser, isPending: invitePending } = useInviteUser();
  const updateUser = useUpdateUser(initialData?.id || '');
  const { data: rolesData } = useRoles();
  
  const isEdit = mode === 'edit';
  const isPending = isEdit ? updateUser.isPending : invitePending;

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    setValue,
  } = useForm<UserInviteForm | UserUpdateForm>({
    resolver: zodResolver(isEdit ? userUpdateSchema : userInviteSchema),
    mode: 'onChange',
    defaultValues: isEdit ? {
      first_name: '',
      last_name: '',
      phone: '',
      role_id: '',
      email_signature: '',
    } : {
      email: '',
      role_id: '',
    },
  });

  useEffect(() => {
    if (isEdit && initialData) {
      setValue('first_name', initialData.first_name || '');
      setValue('last_name', initialData.last_name || '');
      setValue('phone', initialData.phone || '');
      setValue('role_id', initialData.role_id || '');
      setValue('email_signature', initialData.email_signature || '');
    } else {
      reset();
    }
  }, [isEdit, initialData, setValue, reset]);

  const onSubmit = (data: UserInviteForm | UserUpdateForm) => {
    if (isEdit) {
      updateUser.mutate(
        { data: data as any, version: initialData?.version || 1 },
        {
          onSuccess: () => {
            reset();
            onClose();
          }
        }
      );
    } else {
      inviteUser(data as UserInviteForm, {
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
      title={isEdit ? 'Edit User' : 'Invite User'}
      subtitle={isEdit ? 'Update user information and role' : 'Fill in the details below to invite a new team member'}
      icon={isEdit ? <Edit size={20} /> : <UserPlus size={20} />}
      maxWidth="md"
      footer={
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="user-form"
            isLoading={isPending}
            loadingText={isEdit ? 'Saving...' : 'Sending...'}
            disabled={!isValid}
          >
            {isEdit ? 'Save Changes' : 'Send Invite'}
          </Button>
        </div>
      }
    >
      <form id="user-form" onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <FormSection title="User Information" icon={isEdit ? <Edit size={18} /> : <UserPlus size={18} />}>
          {!isEdit && (
            <>
              <FormField id="email" label="Email" required error={(errors as any).email?.message} hint="User will receive an invitation at this email">
                <Input type="email" {...register('email')} placeholder="john@example.com" />
              </FormField>
              <FormField id="role_id" label="Role" required error={errors.role_id?.message}>
                <Select {...register('role_id')}>
                  <option value="">Select a role...</option>
                  {rolesData?.data?.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </Select>
              </FormField>
            </>
          )}
          {isEdit && (
            <>
              <FormField id="first_name" label="First Name" required error={(errors as any).first_name?.message}>
                <Input {...register('first_name')} placeholder="John" />
              </FormField>
              <FormField id="last_name" label="Last Name" required error={(errors as any).last_name?.message}>
                <Input {...register('last_name')} placeholder="Doe" />
              </FormField>
              <FormField id="phone" label="Phone" error={(errors as any).phone?.message}>
                <Input {...register('phone')} placeholder="+1 234 567 890" />
              </FormField>
              <FormField id="role_id" label="Role" required error={errors.role_id?.message}>
                <Select {...register('role_id')}>
                  <option value="">Select a role...</option>
                  {rolesData?.data?.map(role => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </Select>
              </FormField>
              <FormField id="email_signature" label="Email Signature" error={(errors as any).email_signature?.message}>
                <Input {...register('email_signature')} placeholder="Best regards, John" />
              </FormField>
            </>
          )}
        </FormSection>
      </form>
    </Dialog>
  );
}
