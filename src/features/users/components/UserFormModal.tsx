import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { User } from '@/types';
import { USER_ROLES, USER_STATUSES } from '@/types';
import { Modal } from '@/components/modals/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/forms/FormField';
import { ApiError, getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';
import { userFormSchema, type UserFormValues } from '../schemas';
import { useCreateUser, useUpdateUser } from '../hooks/useUsers';
import { usersService } from '../services/usersService';

const EMPTY: UserFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  avatar: '',
  role: 'Customer',
  status: 'Active',
  address: { street: '', city: '', state: '', postalCode: '', country: 'United States' },
};

function toValues(user: User): UserFormValues {
  const { firstName, lastName, email, phone, avatar, role, status, address } = user;
  return { firstName, lastName, email, phone, avatar, role, status, address: { ...address } };
}

export interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  user?: User | null;
  onSaved?: (user: User) => void;
}

export function UserFormModal({ open, onClose, user, onSaved }: UserFormModalProps) {
  const isEdit = Boolean(user);
  const create = useCreateUser();
  const update = useUpdateUser();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UserFormValues>({ resolver: zodResolver(userFormSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (open) reset(user ? toValues(user) : EMPTY);
  }, [open, user, reset]);

  const onSubmit = async (values: UserFormValues) => {
    // Async duplicate-email check gives immediate field feedback before saving.
    if (await usersService.isEmailTaken(values.email, user?.id)) {
      setError('email', { message: 'A user with this email address already exists.' });
      return;
    }
    try {
      const saved = isEdit && user ? await update.mutateAsync({ id: user.id, input: values }) : await create.mutateAsync(values);
      if (isEdit) toast.success('User updated', `${saved.firstName} ${saved.lastName} was saved.`);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.field === 'email') setError('email', { message: error.message });
      else toast.error('Could not save user', getErrorMessage(error));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!isSubmitting}
      title={isEdit ? 'Edit user' : 'Create user'}
      description={isEdit ? `Update ${user?.firstName} ${user?.lastName}'s account.` : 'Add a new customer or staff account.'}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={isSubmitting} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-label">Personal information</legend>
          <FormField label="First name" error={errors.firstName?.message} required>
            <Input data-autofocus {...register('firstName')} autoComplete="off" />
          </FormField>
          <FormField label="Last name" error={errors.lastName?.message} required>
            <Input {...register('lastName')} autoComplete="off" />
          </FormField>
          <FormField label="Email" error={errors.email?.message} required>
            <Input type="email" {...register('email')} autoComplete="off" />
          </FormField>
          <FormField label="Phone" error={errors.phone?.message} required hint="Include country code, e.g. +1 (555) 123-4567">
            <Input type="tel" {...register('phone')} autoComplete="off" />
          </FormField>
          <FormField label="Avatar URL" error={errors.avatar?.message} hint="Optional. Initials are shown when empty." className="sm:col-span-2">
            <Input type="url" placeholder="https://…" {...register('avatar')} />
          </FormField>
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-label">Account</legend>
          <FormField label="Role" error={errors.role?.message} required>
            <Select options={USER_ROLES} {...register('role')} />
          </FormField>
          <FormField label="Status" error={errors.status?.message} required>
            <Select options={USER_STATUSES} {...register('status')} />
          </FormField>
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-label">Address</legend>
          <FormField label="Street" error={errors.address?.street?.message} required className="sm:col-span-2">
            <Input {...register('address.street')} />
          </FormField>
          <FormField label="City" error={errors.address?.city?.message} required>
            <Input {...register('address.city')} />
          </FormField>
          <FormField label="State" error={errors.address?.state?.message} required>
            <Input {...register('address.state')} />
          </FormField>
          <FormField label="Postal code" error={errors.address?.postalCode?.message} required>
            <Input {...register('address.postalCode')} />
          </FormField>
          <FormField label="Country" error={errors.address?.country?.message} required>
            <Input {...register('address.country')} />
          </FormField>
        </fieldset>
      </form>
    </Modal>
  );
}
