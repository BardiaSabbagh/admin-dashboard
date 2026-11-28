import { describe, expect, it } from 'vitest';
import { userFormSchema } from '@/features/users/schemas';
import { productFormSchema, stockDelta } from '@/features/products/schemas';
import { passwordSchema } from '@/features/settings/schemas';

const validUser = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  phone: '+44 20 7946 0958',
  avatar: '',
  role: 'Customer',
  status: 'Active',
  address: { street: '1 Main St', city: 'London', state: 'LDN', postalCode: 'SW1A', country: 'UK' },
};

describe('user form validation', () => {
  it('accepts a valid user', () => {
    expect(userFormSchema.safeParse(validUser).success).toBe(true);
  });

  it.each([
    ['email', 'not-an-email', 'Enter a valid email address'],
    ['phone', 'abc', 'Enter a valid phone number'],
    ['phone', '12-34', 'Enter a valid phone number'],
    ['firstName', '  ', 'First name is required'],
    ['role', 'Owner', 'Select a valid role'],
    ['status', 'Banned', 'Select a valid status'],
  ])('rejects invalid %s (%s)', (field, value, message) => {
    const result = userFormSchema.safeParse({ ...validUser, [field]: value });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.some((i) => i.message.startsWith(message))).toBe(true);
  });
});

const validProduct = {
  name: 'Phone',
  description: 'A great smartphone.',
  sku: 'abc-123',
  categoryId: 'cat-smartphones',
  brand: 'Nova',
  price: 99.99,
  originalPrice: 129,
  stock: 10,
  lowStockThreshold: 5,
  image: '',
  status: 'Active',
};

describe('product form validation', () => {
  it('accepts a valid product and uppercases the SKU', () => {
    const result = productFormSchema.safeParse(validProduct);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.sku).toBe('ABC-123');
  });

  it('rejects an original price lower than price', () => {
    const result = productFormSchema.safeParse({ ...validProduct, originalPrice: 10 });
    expect(result.success).toBe(false);
  });

  it('rejects negative stock, fractional stock and bad SKUs', () => {
    expect(productFormSchema.safeParse({ ...validProduct, stock: -1 }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validProduct, stock: 1.5 }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validProduct, sku: 'has space' }).success).toBe(false);
    expect(productFormSchema.safeParse({ ...validProduct, price: Number.NaN }).success).toBe(false);
  });

  it('computes stock deltas', () => {
    expect(stockDelta(10, { mode: 'add', quantity: 5 })).toBe(5);
    expect(stockDelta(10, { mode: 'remove', quantity: 3 })).toBe(-3);
    expect(stockDelta(10, { mode: 'set', quantity: 4 })).toBe(-6);
  });
});

describe('password validation (demo)', () => {
  it('enforces strength and confirmation', () => {
    expect(passwordSchema.safeParse({ currentPassword: 'old', newPassword: 'weak', confirmPassword: 'weak' }).success).toBe(false);
    expect(passwordSchema.safeParse({ currentPassword: 'old', newPassword: 'Strong123', confirmPassword: 'Strong124' }).success).toBe(false);
    expect(passwordSchema.safeParse({ currentPassword: 'old', newPassword: 'Strong123', confirmPassword: 'Strong123' }).success).toBe(true);
  });
});
