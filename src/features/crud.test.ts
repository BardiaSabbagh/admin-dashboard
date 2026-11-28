import { beforeEach, describe, expect, it } from 'vitest';
import { generateSeed } from '@/services/mock/seed';
import { getDb, setDbForTesting } from '@/services/mock/db';
import { mockUsersService as users } from '@/features/users/services/usersService';
import { mockProductsService as products } from '@/features/products/services/productsService';
import type { UserInput } from '@/features/users/types';
import type { ProductInput } from '@/features/products/types';

beforeEach(() => setDbForTesting(generateSeed(new Date('2026-11-28T18:00:00'))));

const newUser: UserInput = {
  firstName: 'Test',
  lastName: 'Person',
  email: 'test.person@example.org',
  phone: '+1 (555) 000-1111',
  avatar: '',
  role: 'Customer',
  status: 'Active',
  address: { street: '1 Main St', city: 'Austin', state: 'TX', postalCode: '73301', country: 'United States' },
};

describe('users CRUD', () => {
  it('creates, reads, updates and deletes a user', async () => {
    const created = await users.create(newUser);
    expect(created.id).toMatch(/^USR-/);
    expect(created.totalOrders).toBe(0);
    expect((await users.get(created.id)).email).toBe(newUser.email);

    const updated = await users.update(created.id, { status: 'Suspended', role: 'Manager' });
    expect(updated).toMatchObject({ status: 'Suspended', role: 'Manager' });

    await users.remove(created.id);
    await expect(users.get(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it('rejects duplicate emails (case-insensitive)', async () => {
    const existing = getDb().users[3]!;
    await expect(users.create({ ...newUser, email: existing.email.toUpperCase() })).rejects.toMatchObject({ field: 'email' });
    expect(await users.isEmailTaken(existing.email)).toBe(true);
    expect(await users.isEmailTaken(existing.email, existing.id)).toBe(false);
  });

  it('blocks deleting users that have orders', async () => {
    const withOrders = getDb().orders[0]!.userId;
    await expect(users.remove(withOrders)).rejects.toThrow(/cannot be deleted/);
  });

  it('derives totalOrders from the orders dataset', async () => {
    const userId = getDb().orders[0]!.userId;
    const user = await users.get(userId);
    expect(user.totalOrders).toBe(getDb().orders.filter((o) => o.userId === userId).length);
  });

  it('filters by role and status and searches by name, email and phone', async () => {
    const admins = await users.list({ role: 'Admin', pageSize: 100 });
    expect(admins.data.length).toBeGreaterThan(0);
    expect(admins.data.every((u) => u.role === 'Admin')).toBe(true);
    const target = getDb().users[10]!;
    expect((await users.list({ search: target.lastName })).data.some((u) => u.id === target.id)).toBe(true);
    expect((await users.list({ search: target.email })).data[0]?.id).toBe(target.id);
    expect((await users.list({ search: target.phone.slice(-8) })).data.some((u) => u.id === target.id)).toBe(true);
  });

  it('propagates name changes to the customer orders', async () => {
    const userId = getDb().orders[0]!.userId;
    await users.update(userId, { firstName: 'Renamed' });
    expect(getDb().orders.filter((o) => o.userId === userId).every((o) => o.customerName.startsWith('Renamed '))).toBe(true);
  });
});

const newProduct: ProductInput = {
  name: 'Test Phone',
  description: 'A test product description.',
  sku: 'TST-0001',
  categoryId: 'cat-smartphones',
  brand: 'Testco',
  price: 199,
  originalPrice: 249,
  stock: 12,
  lowStockThreshold: 5,
  image: '',
  status: 'Active',
};

describe('products CRUD & stock', () => {
  it('creates, updates and deletes a product', async () => {
    const created = await products.create(newProduct);
    expect(created.categoryName).toBe('Smartphones');
    const updated = await products.update(created.id, { price: 149 });
    expect(updated.price).toBe(149);
    await products.remove(created.id);
    await expect(products.get(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it('rejects duplicate SKUs', async () => {
    const sku = getDb().products[0]!.sku;
    await expect(products.create({ ...newProduct, sku })).rejects.toMatchObject({ field: 'sku' });
  });

  it('blocks deleting products referenced by orders', async () => {
    const productId = getDb().orders[0]!.items[0]!.productId;
    await expect(products.remove(productId)).rejects.toThrow(/Archived/);
  });

  it('adjusts stock, prevents negatives and raises a low-stock notification', async () => {
    const created = await products.create({ ...newProduct, stock: 20, lowStockThreshold: 5 });
    expect((await products.adjustStock(created.id, { delta: 5, reason: '' })).stock).toBe(25);
    await expect(products.adjustStock(created.id, { delta: -100, reason: '' })).rejects.toThrow(/Cannot remove/);
    const before = getDb().notifications.length;
    expect((await products.adjustStock(created.id, { delta: -22, reason: '' })).stock).toBe(3);
    expect(getDb().notifications.length).toBe(before + 1);
    expect(getDb().notifications[0]?.type).toBe('stock');
  });

  it('filters by category, brand and stock status and sorts by price', async () => {
    const res = await products.list({ categoryId: 'cat-laptops', pageSize: 100 });
    expect(res.data.every((p) => p.categoryId === 'cat-laptops')).toBe(true);
    const out = await products.list({ stockStatus: 'Out of stock', pageSize: 100 });
    expect(out.data.every((p) => p.stock === 0)).toBe(true);
    const sorted = await products.list({ sortBy: 'price', sortDir: 'desc', pageSize: 100 });
    const prices = sorted.data.map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it('manages categories and protects non-empty ones', async () => {
    const cat = await products.createCategory('Wearables');
    await expect(products.createCategory('wearables')).rejects.toMatchObject({ status: 409 });
    const renamed = await products.renameCategory(cat.id, 'Wearable Tech');
    expect(renamed.name).toBe('Wearable Tech');
    await products.deleteCategory(cat.id);
    await expect(products.deleteCategory('cat-laptops')).rejects.toThrow(/Move or delete/);
  });
});
