import { addHours, addMinutes, startOfDay, subDays } from 'date-fns';
import type {
  Address,
  AppNotification,
  Category,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductRecord,
  StatusHistoryEntry,
  StoreSettings,
  UserRecord,
  UserStatus,
} from '@/types';
import { createRandom, type Random } from '@/utils/random';
import { CATALOG, CATEGORIES, CITIES, FIRST_NAMES, LAST_NAMES, STREETS } from './catalog';
import { round2 } from './money';

export interface Database {
  version: number;
  seededAt: string;
  users: UserRecord[];
  products: ProductRecord[];
  categories: Category[];
  orders: Order[];
  notifications: AppNotification[];
  settings: StoreSettings;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  general: {
    storeName: 'Voltline Electronics',
    storeDescription: 'Consumer electronics, computers and smart home devices shipped nationwide.',
    contactEmail: 'support@example.com',
    contactPhone: '+1 (555) 010-2030',
    storeAddress: '500 Market St, San Francisco, CA 94105',
    currency: 'USD',
    timezone: 'America/New_York',
  },
  notifications: { order: true, stock: true, payment: true, customer: true },
};

export const DB_VERSION = 1;
export const DEFAULT_SEED = 20241128;
export const HISTORY_DAYS = 730; // two years of order history
export const DEMO_ADMIN_ID = 'USR-0001';

const pad = (n: number, size = 4) => String(n).padStart(size, '0');

function makeAddress(rand: Random): Address {
  const loc = rand.pick(CITIES);
  return {
    street: `${rand.int(10, 9800)} ${rand.pick(STREETS)}`,
    city: loc.city,
    state: loc.state,
    postalCode: loc.postal,
    country: 'United States',
  };
}

function makePhone(rand: Random) {
  return `+1 (${rand.int(201, 989)}) ${rand.int(200, 999)}-${pad(rand.int(0, 9999))}`;
}

function generateUsers(rand: Random, anchor: Date): UserRecord[] {
  const users: UserRecord[] = [];
  const used = new Set<string>();
  const staff: { first: string; last: string; role: UserRecord['role'] }[] = [
    { first: 'Alex', last: 'Morgan', role: 'Admin' },
    { first: 'Jordan', last: 'Reyes', role: 'Admin' },
    { first: 'Taylor', last: 'Brooks', role: 'Manager' },
    { first: 'Casey', last: 'Nakamura', role: 'Manager' },
    { first: 'Riley', last: 'Okafor', role: 'Manager' },
  ];

  const total = 80;
  for (let i = 0; i < total; i++) {
    const staffMember = staff[i];
    const firstName = staffMember?.first ?? rand.pick(FIRST_NAMES);
    const lastName = staffMember?.last ?? rand.pick(LAST_NAMES);
    let base = `${firstName}.${lastName}`.toLowerCase();
    if (used.has(base)) base = `${base}${rand.int(2, 99)}`;
    while (used.has(base)) base = `${base}${rand.int(0, 9)}`;
    used.add(base);

    // Staff joined early; customer sign-ups accelerate over time (skewed towards recent dates).
    const daysAgo = staffMember
      ? rand.int(HISTORY_DAYS + 30, HISTORY_DAYS + 200)
      : Math.floor(Math.pow(rand.next(), 1.35) * (HISTORY_DAYS + 60));
    const registrationDate = addHours(startOfDay(subDays(anchor, daysAgo)), rand.int(8, 21));
    const status: UserStatus = staffMember
      ? 'Active'
      : rand.weighted<UserStatus>([
          ['Active', 85],
          ['Inactive', 10],
          ['Suspended', 5],
        ]);

    users.push({
      id: `USR-${pad(i + 1)}`,
      firstName,
      lastName,
      email: staffMember ? `${base}@example.com` : `${base}@example.net`,
      phone: makePhone(rand),
      avatar: '',
      role: staffMember?.role ?? 'Customer',
      status,
      registrationDate: registrationDate.toISOString(),
      lastActive: registrationDate.toISOString(),
      address: makeAddress(rand),
    });
  }
  return users;
}

function generateProducts(rand: Random, anchor: Date): ProductRecord[] {
  return CATALOG.map((item, index) => {
    const category = CATEGORIES.find((c) => c.slug === item.category);
    if (!category) throw new Error(`Unknown category ${item.category}`);
    // The last three catalog items are recent launches.
    const isNew = index >= CATALOG.length - 3;
    const createdAt = subDays(anchor, isNew ? rand.int(25, 80) : rand.int(HISTORY_DAYS + 5, HISTORY_DAYS + 300));
    const onSale = rand.chance(0.3);
    const threshold = rand.pick([5, 10, 10, 15, 20]);
    let stock = rand.int(threshold + 5, 180);
    if (index % 9 === 4) stock = rand.int(1, threshold - 1); // low stock
    if (index % 13 === 7) stock = 0; // out of stock
    const brandCode = item.brand.slice(0, 3).toUpperCase();
    return {
      id: `PRD-${pad(index + 1)}`,
      name: item.name,
      description: item.description,
      sku: `${brandCode}-${category.slug.slice(0, 3).toUpperCase()}-${pad(1000 + index * 7)}`,
      categoryId: category.id,
      brand: item.brand,
      price: item.price,
      originalPrice: onSale ? round2(item.price * rand.float(1.1, 1.25)) : item.price,
      stock,
      lowStockThreshold: threshold,
      image: `/products/${category.slug}.svg`,
      status: index === CATALOG.length - 1 ? 'Draft' : 'Active',
      rating: round2(rand.float(3.7, 4.9)),
      reviewCount: rand.int(14, 2600),
      createdAt: createdAt.toISOString(),
      updatedAt: subDays(anchor, rand.int(1, 40)).toISOString(),
    };
  });
}

function statusForAge(rand: Random, ageDays: number): OrderStatus {
  if (ageDays < 1) return rand.weighted<OrderStatus>([['Pending', 60], ['Processing', 32], ['Cancelled', 8]]);
  if (ageDays < 3) return rand.weighted<OrderStatus>([['Pending', 15], ['Processing', 50], ['Shipped', 28], ['Cancelled', 7]]);
  if (ageDays < 8) return rand.weighted<OrderStatus>([['Processing', 10], ['Shipped', 55], ['Delivered', 28], ['Cancelled', 7]]);
  return rand.weighted<OrderStatus>([['Delivered', 92], ['Cancelled', 8]]);
}

function paymentFor(rand: Random, status: OrderStatus, method: PaymentMethod): PaymentStatus {
  if (status === 'Cancelled') return rand.weighted<PaymentStatus>([['Refunded', 70], ['Failed', 30]]);
  if (status === 'Pending') {
    if (method === 'Bank Transfer') return 'Pending';
    return rand.weighted<PaymentStatus>([['Paid', 55], ['Pending', 35], ['Failed', 10]]);
  }
  return 'Paid';
}

const FLOW: OrderStatus[] = ['Pending', 'Processing', 'Shipped', 'Delivered'];

function buildHistory(rand: Random, status: OrderStatus, createdAt: Date, anchor: Date): StatusHistoryEntry[] {
  const history: StatusHistoryEntry[] = [{ status: 'Pending', date: createdAt.toISOString(), note: 'Order placed', changedBy: 'System' }];
  let cursor = createdAt;
  const advance = (hours: [number, number]) => {
    const next = addMinutes(cursor, rand.int(hours[0] * 60, hours[1] * 60));
    cursor = next.getTime() > anchor.getTime() ? anchor : next;
    return cursor.toISOString();
  };
  if (status === 'Cancelled') {
    const reachedProcessing = rand.chance(0.4);
    if (reachedProcessing) history.push({ status: 'Processing', date: advance([1, 10]), changedBy: 'Taylor Brooks' });
    history.push({
      status: 'Cancelled',
      date: advance([1, 20]),
      note: rand.pick(['Cancelled by customer', 'Payment could not be processed', 'Item unavailable at warehouse']),
      changedBy: rand.pick(['System', 'Taylor Brooks', 'Casey Nakamura']),
    });
    return history;
  }
  const targetIndex = FLOW.indexOf(status);
  const durations: [number, number][] = [[0, 0], [1, 12], [12, 40], [24, 96]];
  for (let i = 1; i <= targetIndex; i++) {
    const range = durations[i] ?? [1, 12];
    history.push({
      status: FLOW[i] as OrderStatus,
      date: advance(range),
      note: FLOW[i] === 'Shipped' ? `Tracking #1Z${rand.int(100000, 999999)}${rand.int(1000, 9999)}` : undefined,
      changedBy: rand.pick(['Taylor Brooks', 'Casey Nakamura', 'Riley Okafor']),
    });
  }
  return history;
}

function generateOrders(rand: Random, anchor: Date, users: UserRecord[], products: ProductRecord[]): Order[] {
  const customers = users.filter((u) => u.role === 'Customer');
  const orders: Order[] = [];
  const today = startOfDay(anchor);

  // Walk forward through history; daily volume grows over time with weekly seasonality.
  for (let daysAgo = HISTORY_DAYS - 1; daysAgo >= 0; daysAgo--) {
    const day = subDays(today, daysAgo);
    const progress = 1 - daysAgo / HISTORY_DAYS;
    const month = day.getMonth();
    const seasonal = month === 10 || month === 11 ? 1.45 : month === 0 ? 0.85 : 1;
    const weekend = day.getDay() === 0 || day.getDay() === 6 ? 1.15 : 1;
    const expected = (0.7 + progress * 1.3) * seasonal * weekend;
    let count = Math.floor(expected);
    if (rand.chance(expected - count)) count++;

    const eligible = customers.filter((c) => new Date(c.registrationDate).getTime() <= day.getTime());
    const available = products.filter((p) => new Date(p.createdAt).getTime() <= day.getTime() && p.status !== 'Draft');
    if (eligible.length === 0 || available.length === 0) continue;

    for (let n = 0; n < count; n++) {
      const createdAt = addMinutes(day, rand.int(7 * 60, 23 * 60));
      if (createdAt.getTime() > anchor.getTime()) continue;
      const customer = rand.pick(eligible);
      const itemCount = rand.weighted<number>([[1, 45], [2, 32], [3, 16], [4, 7]]);
      const chosen = rand.shuffle(available).slice(0, itemCount);
      const items: OrderItem[] = chosen.map((p) => {
        const quantity = p.price > 500 ? 1 : rand.weighted<number>([[1, 70], [2, 22], [3, 8]]);
        return {
          productId: p.id,
          productName: p.name,
          productImage: p.image,
          sku: p.sku,
          quantity,
          unitPrice: p.price,
          totalPrice: round2(p.price * quantity),
        };
      });
      const subtotal = round2(items.reduce((s, i) => s + i.totalPrice, 0));
      const discount = rand.chance(0.15) ? round2(subtotal * 0.1) : 0;
      const shipping = subtotal >= 100 ? 0 : 9.99;
      const total = round2(subtotal - discount + shipping);
      const ageDays = (anchor.getTime() - createdAt.getTime()) / 86_400_000;
      const orderStatus = statusForAge(rand, ageDays);
      const paymentMethod = rand.weighted<PaymentMethod>([['Credit Card', 55], ['PayPal', 22], ['Apple Pay', 15], ['Bank Transfer', 8]]);
      const statusHistory = buildHistory(rand, orderStatus, createdAt, anchor);
      const last = statusHistory[statusHistory.length - 1];
      orders.push({
        id: '',
        userId: customer.id,
        customerName: `${customer.firstName} ${customer.lastName}`,
        customerEmail: customer.email,
        items,
        subtotal,
        discount,
        shipping,
        total,
        paymentMethod,
        paymentStatus: paymentFor(rand, orderStatus, paymentMethod),
        orderStatus,
        shippingAddress: rand.chance(0.85) ? customer.address : makeAddress(rand),
        createdAt: createdAt.toISOString(),
        updatedAt: last?.date ?? createdAt.toISOString(),
        statusHistory,
      });
    }
  }

  orders.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  orders.forEach((o, i) => {
    o.id = `ORD-${10001 + i}`;
  });
  return orders;
}

export function generateNotifications(
  anchor: Date,
  users: UserRecord[],
  products: ProductRecord[],
  orders: Order[],
): AppNotification[] {
  const notes: AppNotification[] = [];
  const recentOrders = [...orders].reverse().slice(0, 5);
  recentOrders.forEach((o, i) =>
    notes.push({
      id: `NTF-order-${o.id}`,
      type: 'order',
      title: 'New order received',
      message: `${o.customerName} placed ${o.id} (${o.items.length} item${o.items.length > 1 ? 's' : ''}).`,
      createdAt: o.createdAt,
      read: i > 1,
      link: `/orders/${o.id}`,
    }),
  );
  products
    .filter((p) => p.stock <= p.lowStockThreshold)
    .slice(0, 4)
    .forEach((p, i) =>
      notes.push({
        id: `NTF-stock-${p.id}`,
        type: 'stock',
        title: p.stock === 0 ? 'Out of stock' : 'Low stock alert',
        message: `${p.name} has ${p.stock} unit${p.stock === 1 ? '' : 's'} left (threshold ${p.lowStockThreshold}).`,
        createdAt: subDays(anchor, i).toISOString(),
        read: i > 0,
        link: `/products/${p.id}`,
      }),
    );
  [...orders]
    .reverse()
    .filter((o) => o.paymentStatus === 'Failed' || o.paymentStatus === 'Refunded')
    .slice(0, 3)
    .forEach((o, i) =>
      notes.push({
        id: `NTF-payment-${o.id}`,
        type: 'payment',
        title: o.paymentStatus === 'Failed' ? 'Payment failed' : 'Payment refunded',
        message: `${o.id} · ${o.customerName}`,
        createdAt: o.updatedAt,
        read: i > 0,
        link: `/orders/${o.id}`,
      }),
    );
  [...users]
    .filter((u) => u.role === 'Customer')
    .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
    .slice(0, 3)
    .forEach((u, i) =>
      notes.push({
        id: `NTF-customer-${u.id}`,
        type: 'customer',
        title: 'New customer registered',
        message: `${u.firstName} ${u.lastName} created an account.`,
        createdAt: u.registrationDate,
        read: i > 0,
        link: `/users/${u.id}`,
      }),
    );
  return notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Generates the full, internally consistent demo dataset. Deterministic for a given seed + anchor day. */
export function generateSeed(anchor: Date = new Date(), seed = DEFAULT_SEED): Database {
  const rand = createRandom(seed);
  const users = generateUsers(rand, anchor);
  const products = generateProducts(rand, anchor);
  const orders = generateOrders(rand, anchor, users, products);

  // lastActive = most recent order for customers, or a recent login for staff.
  const lastOrder = new Map<string, string>();
  for (const o of orders) lastOrder.set(o.userId, o.createdAt);
  for (const u of users) {
    const fromOrders = lastOrder.get(u.id);
    if (u.role !== 'Customer') u.lastActive = subDays(anchor, rand.int(0, 3)).toISOString();
    else if (fromOrders) u.lastActive = fromOrders;
  }

  const categories: Category[] = CATEGORIES.map((c) => ({ ...c }));
  return {
    version: DB_VERSION,
    seededAt: anchor.toISOString(),
    users,
    products,
    categories,
    orders,
    notifications: generateNotifications(anchor, users, products, orders),
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
