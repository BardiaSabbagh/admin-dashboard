import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Database, Info, Monitor, Moon, ShieldAlert, Sun } from 'lucide-react';
import type { NotificationPreferences, StoreSettings } from '@/types';
import { CURRENCIES } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Checkbox';
import { Avatar } from '@/components/ui/Avatar';
import { FormField } from '@/components/forms/FormField';
import { ConfirmDialog } from '@/components/modals/ConfirmDialog';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore, type ThemePreference } from '@/stores/themeStore';
import { useUiStore } from '@/stores/uiStore';
import { toast } from '@/stores/toastStore';
import { ApiError, getErrorMessage } from '@/services/api/errors';
import { usersService } from '@/features/users/services/usersService';
import { invalidateDomain } from '@/services/api/queryKeys';
import { cn } from '@/utils/cn';
import { settingsService } from '../services/settingsService';
import { useUpdateGeneralSettings, useUpdateNotificationPreferences } from '../hooks/useSettings';
import {
  generalSettingsSchema,
  passwordSchema,
  profileSchema,
  TIMEZONES,
  type GeneralSettingsValues,
  type PasswordValues,
  type ProfileValues,
} from '../schemas';

function FormActions({ dirty, submitting, onReset }: { dirty: boolean; submitting: boolean; onReset: () => void }) {
  return (
    <div className="flex justify-end gap-2 border-t border-border pt-4">
      <Button variant="outline" onClick={onReset} disabled={!dirty || submitting}>
        Discard
      </Button>
      <Button type="submit" loading={submitting} disabled={!dirty}>
        Save changes
      </Button>
    </div>
  );
}

export function GeneralSettingsForm({ settings }: { settings: StoreSettings }) {
  const update = useUpdateGeneralSettings();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<GeneralSettingsValues>({ resolver: zodResolver(generalSettingsSchema), defaultValues: settings.general });

  useEffect(() => reset(settings.general), [settings.general, reset]);

  const onSubmit = async (values: GeneralSettingsValues) => {
    try {
      await update.mutateAsync(values);
      toast.success('Store settings saved', 'Currency and timezone changes apply across the app.');
    } catch (e) {
      toast.error('Could not save settings', getErrorMessage(e));
    }
  };

  return (
    <Card title="General" description="Store details shown to customers and used for formatting.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Store name" error={errors.storeName?.message} required>
            <Input {...register('storeName')} />
          </FormField>
          <FormField label="Contact email" error={errors.contactEmail?.message} required>
            <Input type="email" {...register('contactEmail')} />
          </FormField>
          <FormField label="Store description" error={errors.storeDescription?.message} className="sm:col-span-2">
            <Textarea rows={3} {...register('storeDescription')} />
          </FormField>
          <FormField label="Contact phone" error={errors.contactPhone?.message} required>
            <Input type="tel" {...register('contactPhone')} />
          </FormField>
          <FormField label="Store address" error={errors.storeAddress?.message} required>
            <Input {...register('storeAddress')} />
          </FormField>
          <FormField label="Currency" error={errors.currency?.message} required hint="Display only — amounts are not converted.">
            <Select options={CURRENCIES} {...register('currency')} />
          </FormField>
          <FormField label="Timezone" error={errors.timezone?.message} required hint="Used for displayed dates and times.">
            <Select options={TIMEZONES} {...register('timezone')} />
          </FormField>
        </div>
        <FormActions dirty={isDirty} submitting={isSubmitting} onReset={() => reset(settings.general)} />
      </form>
    </Card>
  );
}

export function ProfileSettingsForm() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const client = useQueryClient();
  const defaults: ProfileValues = {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    avatar: user?.avatar ?? '',
  };
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: defaults });

  if (!user) return null;
  const preview = watch(['firstName', 'lastName', 'avatar']);

  const onSubmit = async (values: ProfileValues) => {
    try {
      // The profile is the signed-in staff member's user record, so changes show up in Users too.
      const saved = await usersService.update(user.id, values);
      updateProfile({ firstName: saved.firstName, lastName: saved.lastName, email: saved.email, phone: saved.phone, avatar: saved.avatar });
      await invalidateDomain(client, 'users');
      reset(values);
      toast.success('Profile updated');
    } catch (e) {
      if (e instanceof ApiError && e.field === 'email') setError('email', { message: e.message });
      else toast.error('Could not update profile', getErrorMessage(e));
    }
  };

  return (
    <Card title="Profile" description="Your personal account details.">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="flex items-center gap-4">
          <Avatar name={`${preview[0]} ${preview[1]}`} src={preview[2]} size="lg" />
          <div>
            <p className="font-medium text-fg">
              {preview[0]} {preview[1]}
            </p>
            <p className="text-sm text-fg-muted">{user.role}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="First name" error={errors.firstName?.message} required>
            <Input {...register('firstName')} />
          </FormField>
          <FormField label="Last name" error={errors.lastName?.message} required>
            <Input {...register('lastName')} />
          </FormField>
          <FormField label="Email" error={errors.email?.message} required>
            <Input type="email" {...register('email')} />
          </FormField>
          <FormField label="Phone" error={errors.phone?.message} required>
            <Input type="tel" {...register('phone')} />
          </FormField>
          <FormField label="Avatar URL" error={errors.avatar?.message} hint="Leave empty to show your initials." className="sm:col-span-2">
            <Input type="url" placeholder="https://…" {...register('avatar')} />
          </FormField>
        </div>
        <FormActions dirty={isDirty} submitting={isSubmitting} onReset={() => reset(defaults)} />
      </form>
    </Card>
  );
}

const NOTIFICATION_OPTIONS: { key: keyof NotificationPreferences; label: string; description: string }[] = [
  { key: 'order', label: 'New orders', description: 'When a customer places a new order.' },
  { key: 'stock', label: 'Low stock', description: 'When a product falls to or below its stock threshold.' },
  { key: 'payment', label: 'Payments', description: 'Failed payments and refunds.' },
  { key: 'customer', label: 'Customer registrations', description: 'When a new customer account is created.' },
];

export function NotificationSettingsForm({ settings }: { settings: StoreSettings }) {
  const [prefs, setPrefs] = useState(settings.notifications);
  const update = useUpdateNotificationPreferences();
  useEffect(() => setPrefs(settings.notifications), [settings.notifications]);
  const dirty = NOTIFICATION_OPTIONS.some((o) => prefs[o.key] !== settings.notifications[o.key]);

  return (
    <Card title="Notifications" description="Choose which events appear in the notification menu.">
      <div className="space-y-5">
        {NOTIFICATION_OPTIONS.map((o) => (
          <Switch key={o.key} label={o.label} description={o.description} checked={prefs[o.key]} onChange={(v) => setPrefs({ ...prefs, [o.key]: v })} />
        ))}
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" disabled={!dirty || update.isPending} onClick={() => setPrefs(settings.notifications)}>
            Discard
          </Button>
          <Button
            disabled={!dirty}
            loading={update.isPending}
            onClick={() =>
              update.mutate(prefs, {
                onSuccess: () => toast.success('Notification preferences saved'),
                onError: (e) => toast.error('Could not save preferences', getErrorMessage(e)),
              })
            }
          >
            Save preferences
          </Button>
        </div>
      </div>
    </Card>
  );
}

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun; description: string }[] = [
  { value: 'light', label: 'Light', icon: Sun, description: 'Bright interface' },
  { value: 'dark', label: 'Dark', icon: Moon, description: 'Easier on the eyes at night' },
  { value: 'system', label: 'System', icon: Monitor, description: 'Follow your OS setting' },
];

export function AppearanceSettings() {
  const { theme, setTheme } = useThemeStore();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  return (
    <Card title="Appearance" description="Saved in this browser and applied immediately.">
      <div role="radiogroup" aria-label="Theme" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {THEMES.map(({ value, label, icon: Icon, description }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            onClick={() => setTheme(value)}
            className={cn(
              'flex items-start gap-3 rounded-lg border p-4 text-left transition-colors',
              theme === value ? 'border-primary bg-primary-soft/30 ring-1 ring-primary' : 'border-border hover:bg-surface-muted/60',
            )}
          >
            <Icon className="mt-0.5 h-5 w-5 text-fg-muted" aria-hidden />
            <span>
              <span className="block text-sm font-medium text-fg">{label}</span>
              <span className="block text-xs text-fg-muted">{description}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mt-6 border-t border-border pt-5">
        <Switch label="Collapsed sidebar" description="Show icons only in the desktop sidebar." checked={sidebarCollapsed} onChange={toggleSidebar} />
      </div>
    </Card>
  );
}

export function SecuritySettings() {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });

  const onSubmit = async (values: PasswordValues) => {
    try {
      await settingsService.changePassword(values);
      reset();
      toast.info('Demo only — password not changed', 'This frontend has no authentication server, so nothing was stored.');
    } catch (e) {
      if (e instanceof ApiError && e.field === 'newPassword') setError('newPassword', { message: e.message });
      else toast.error('Could not change password', getErrorMessage(e));
    }
  };

  return (
    <Card title="Security" description="Change your password.">
      <div className="mb-5 flex gap-3 rounded-lg border border-warning/40 bg-warning-soft/40 p-3.5 text-sm text-fg">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning-fg" aria-hidden />
        <p>
          <strong>Demo interface.</strong> This app has no backend: passwords are validated in the browser only and are never sent or stored.
          A real implementation must verify the current password and update credentials on the server.
        </p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-md space-y-4">
        <FormField label="Current password" error={errors.currentPassword?.message} required>
          <Input type="password" autoComplete="current-password" {...register('currentPassword')} />
        </FormField>
        <FormField label="New password" error={errors.newPassword?.message} required hint="At least 8 characters with upper- and lowercase letters and a number.">
          <Input type="password" autoComplete="new-password" {...register('newPassword')} />
        </FormField>
        <FormField label="Confirm new password" error={errors.confirmPassword?.message} required>
          <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
        </FormField>
        <Button type="submit" loading={isSubmitting}>
          Update password
        </Button>
      </form>
    </Card>
  );
}

export function DemoDataSettings() {
  const [confirm, setConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const client = useQueryClient();
  const { simulateErrors, setSimulateErrors } = useUiStore();

  return (
    <Card title="Demo data" description="Mock API controls for demonstrating the app.">
      <div className="space-y-5">
        <div className="flex gap-3 rounded-lg bg-surface-muted/60 p-3.5 text-sm text-fg-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <p>All data is generated in your browser and changes are saved to localStorage. Nothing is sent to a server.</p>
        </div>
        <Switch
          label="Simulate API errors"
          description="Make every mock request fail to preview error states. Not persisted."
          checked={simulateErrors}
          onChange={(v) => {
            setSimulateErrors(v);
            void client.invalidateQueries();
          }}
        />
        <div className="flex flex-col items-start justify-between gap-3 border-t border-border pt-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-fg">Reset demo data</p>
            <p className="text-xs text-fg-muted">Regenerate users, products, orders and settings. Your changes will be lost.</p>
          </div>
          <Button variant="danger" leftIcon={<Database className="h-4 w-4" />} onClick={() => setConfirm(true)}>
            Reset data
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        title="Reset demo data?"
        description="All users, orders, products, categories, notifications and settings will be regenerated. This cannot be undone."
        confirmLabel="Reset data"
        loading={resetting}
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setResetting(true);
          try {
            await settingsService.resetDemoData();
            await client.invalidateQueries();
            toast.success('Demo data reset');
            setConfirm(false);
          } catch (e) {
            toast.error('Reset failed', getErrorMessage(e));
          } finally {
            setResetting(false);
          }
        }}
      />
    </Card>
  );
}
