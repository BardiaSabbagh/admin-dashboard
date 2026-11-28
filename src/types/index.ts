// Shared domain types. Feature folders re-export the parts they own.

export type ID = string;
export type ISODateString = string;

export const USER_ROLES = ['Admin', 'Manager', 'Customer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ['Active', 'Inactive', 'Suspended'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface Address {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

/** User as stored in the database. Aggregates are derived from orders at read time. */
export interface UserRecord {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar: string;
  role: UserRole;
  status: UserStatus;
  registrationDate: ISODateString;
  lastActive: ISODateString;
  address: Address;
}

export interface User extends UserRecord {
  totalOrders: number;
  totalSpent: number;
}

export interface Category {
  id: ID;
  name: string;
  slug: string;
}

export const PRODUCT_STATUSES = ['Active', 'Draft', 'Archived'] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const STOCK_STATUSES = ['In stock', 'Low stock', 'Out of stock'] as const;
export type StockStatus = (typeof STOCK_STATUSES)[number];

export interface ProductRecord {
  id: ID;
  name: string;
  description: string;
  sku: string;
  categoryId: ID;
  brand: string;
  price: number;
  originalPrice: number;
  stock: number;
  lowStockThreshold: number;
  image: string;
  status: ProductStatus;
  rating: number;
  reviewCount: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface Product extends ProductRecord {
  categoryName: string;
}

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = ['Paid', 'Pending', 'Failed', 'Refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['Credit Card', 'PayPal', 'Apple Pay', 'Bank Transfer'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface OrderItem {
  productId: ID;
  productName: string;
  productImage: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  date: ISODateString;
  note?: string;
  changedBy: string;
}

export interface Order {
  id: ID;
  userId: ID;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  shippingAddress: Address;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  statusHistory: StatusHistoryEntry[];
}

export interface SalesDataPoint {
  date: ISODateString;
  label: string;
  revenue: number;
  orders: number;
  customers: number;
}

export const NOTIFICATION_TYPES = ['order', 'stock', 'payment', 'customer'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface AppNotification {
  id: ID;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: ISODateString;
  read: boolean;
  link: string;
}

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface GeneralSettings {
  storeName: string;
  storeDescription: string;
  contactEmail: string;
  contactPhone: string;
  storeAddress: string;
  currency: Currency;
  timezone: string;
}

export type NotificationPreferences = Record<NotificationType, boolean>;

export interface StoreSettings {
  general: GeneralSettings;
  notifications: NotificationPreferences;
}

// ---------- Query contracts (shared by mock and REST implementations) ----------

export type SortDirection = 'asc' | 'desc';

export interface ListParams<TSort extends string = string> {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: TSort;
  sortDir?: SortDirection;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DateRange {
  from: Date;
  to: Date;
}

export type Granularity = 'day' | 'week' | 'month' | 'year';
