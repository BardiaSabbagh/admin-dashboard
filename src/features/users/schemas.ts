import { z } from 'zod';
import { USER_ROLES, USER_STATUSES } from '@/types';

/** At least 7 digits; digits, spaces, +, -, (, ) and dots only. */
export const PHONE_REGEX = /^\+?[\d\s().-]{7,20}$/;

export const phoneSchema = z
  .string()
  .trim()
  .min(1, 'Phone number is required')
  .regex(PHONE_REGEX, 'Enter a valid phone number, e.g. +1 (555) 123-4567')
  .refine((v) => v.replace(/\D/g, '').length >= 7, 'Phone number must contain at least 7 digits');

export const userFormSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50, 'Max 50 characters'),
  lastName: z.string().trim().min(1, 'Last name is required').max(50, 'Max 50 characters'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: phoneSchema,
  avatar: z.union([z.literal(''), z.string().trim().url('Enter a valid image URL')]),
  role: z.enum(USER_ROLES, { errorMap: () => ({ message: 'Select a valid role' }) }),
  status: z.enum(USER_STATUSES, { errorMap: () => ({ message: 'Select a valid status' }) }),
  address: z.object({
    street: z.string().trim().min(1, 'Street is required'),
    city: z.string().trim().min(1, 'City is required'),
    state: z.string().trim().min(1, 'State is required'),
    postalCode: z.string().trim().min(3, 'Postal code is required').max(12, 'Invalid postal code'),
    country: z.string().trim().min(1, 'Country is required'),
  }),
});

export type UserFormValues = z.infer<typeof userFormSchema>;
