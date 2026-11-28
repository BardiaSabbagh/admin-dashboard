import { z } from 'zod';
import { CURRENCIES } from '@/types';
import { phoneSchema } from '@/features/users/schemas';

export const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Tehran',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
] as const;

export const generalSettingsSchema = z.object({
  storeName: z.string().trim().min(2, 'Store name must be at least 2 characters').max(80, 'Max 80 characters'),
  storeDescription: z.string().trim().max(300, 'Max 300 characters'),
  contactEmail: z.string().trim().min(1, 'Contact email is required').email('Enter a valid email address'),
  contactPhone: phoneSchema,
  storeAddress: z.string().trim().min(5, 'Enter a full address').max(200, 'Max 200 characters'),
  currency: z.enum(CURRENCIES, { errorMap: () => ({ message: 'Select a currency' }) }),
  timezone: z.string().refine((tz) => (TIMEZONES as readonly string[]).includes(tz), 'Select a timezone'),
});

export const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50),
  lastName: z.string().trim().min(1, 'Last name is required').max(50),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: phoneSchema,
  avatar: z.union([z.literal(''), z.string().trim().url('Enter a valid image URL')]),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/\d/, 'Include a number'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
  .refine((v) => v.newPassword !== v.currentPassword, { path: ['newPassword'], message: 'New password must differ from the current one' });

export type GeneralSettingsValues = z.infer<typeof generalSettingsSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type PasswordValues = z.infer<typeof passwordSchema>;
