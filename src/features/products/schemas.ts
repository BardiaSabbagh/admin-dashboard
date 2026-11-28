import { z } from 'zod';
import { PRODUCT_STATUSES } from '@/types';

const money = (label: string) =>
  z
    .number({ invalid_type_error: `${label} must be a number`, required_error: `${label} is required` })
    .min(0.01, `${label} must be greater than 0`)
    .max(100_000, `${label} is too large`)
    .refine((v) => Number.isInteger(Math.round(v * 100)) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Max 2 decimal places');

const wholeNumber = (label: string) =>
  z
    .number({ invalid_type_error: `${label} must be a number`, required_error: `${label} is required` })
    .int(`${label} must be a whole number`)
    .min(0, `${label} cannot be negative`)
    .max(1_000_000, `${label} is too large`);

export const productFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Max 120 characters'),
    description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000, 'Max 1000 characters'),
    sku: z
      .string()
      .trim()
      .min(3, 'SKU must be at least 3 characters')
      .max(32, 'Max 32 characters')
      .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers and dashes only')
      .transform((v) => v.toUpperCase()),
    categoryId: z.string().min(1, 'Select a category'),
    brand: z.string().trim().min(1, 'Brand is required').max(60, 'Max 60 characters'),
    price: money('Price'),
    originalPrice: money('Original price'),
    stock: wholeNumber('Stock'),
    lowStockThreshold: wholeNumber('Threshold').max(10_000, 'Threshold is too large'),
    image: z.string().trim().refine((v) => v === '' || v.startsWith('/') || v.startsWith('data:image/') || /^https?:\/\//.test(v), 'Enter a valid image URL'),
    status: z.enum(PRODUCT_STATUSES, { errorMap: () => ({ message: 'Select a valid status' }) }),
  })
  .refine((v) => v.originalPrice >= v.price, { path: ['originalPrice'], message: 'Original price must be greater than or equal to price' });

export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;

export const stockAdjustmentSchema = z.object({
  mode: z.enum(['add', 'remove', 'set']),
  quantity: z
    .number({ invalid_type_error: 'Enter a quantity' })
    .int('Must be a whole number')
    .min(0, 'Cannot be negative')
    .max(100_000, 'Too large'),
  reason: z.string().trim().max(120, 'Max 120 characters'),
});

export type StockAdjustmentValues = z.infer<typeof stockAdjustmentSchema>;

/** Computes the signed delta for a stock adjustment form submission. */
export function stockDelta(current: number, values: Pick<StockAdjustmentValues, 'mode' | 'quantity'>) {
  if (values.mode === 'add') return values.quantity;
  if (values.mode === 'remove') return -values.quantity;
  return values.quantity - current;
}
