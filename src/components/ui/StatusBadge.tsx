import type { OrderStatus, PaymentStatus, ProductStatus, StockStatus, UserRole, UserStatus } from '@/types';
import { Badge, type BadgeTone } from './Badge';

const ORDER_TONES: Record<OrderStatus, BadgeTone> = {
  Pending: 'warning',
  Processing: 'primary',
  Shipped: 'info',
  Delivered: 'success',
  Cancelled: 'danger',
};

const PAYMENT_TONES: Record<PaymentStatus, BadgeTone> = {
  Paid: 'success',
  Pending: 'warning',
  Failed: 'danger',
  Refunded: 'neutral',
};

const USER_STATUS_TONES: Record<UserStatus, BadgeTone> = {
  Active: 'success',
  Inactive: 'neutral',
  Suspended: 'danger',
};

const ROLE_TONES: Record<UserRole, BadgeTone> = {
  Admin: 'info',
  Manager: 'primary',
  Customer: 'neutral',
};

const PRODUCT_STATUS_TONES: Record<ProductStatus, BadgeTone> = {
  Active: 'success',
  Draft: 'warning',
  Archived: 'neutral',
};

const STOCK_TONES: Record<StockStatus, BadgeTone> = {
  'In stock': 'success',
  'Low stock': 'warning',
  'Out of stock': 'danger',
};

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => (
  <Badge tone={ORDER_TONES[status]} dot>
    {status}
  </Badge>
);
export const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => <Badge tone={PAYMENT_TONES[status]}>{status}</Badge>;
export const UserStatusBadge = ({ status }: { status: UserStatus }) => (
  <Badge tone={USER_STATUS_TONES[status]} dot>
    {status}
  </Badge>
);
export const RoleBadge = ({ role }: { role: UserRole }) => <Badge tone={ROLE_TONES[role]}>{role}</Badge>;
export const ProductStatusBadge = ({ status }: { status: ProductStatus }) => <Badge tone={PRODUCT_STATUS_TONES[status]}>{status}</Badge>;
export const StockBadge = ({ status }: { status: StockStatus }) => (
  <Badge tone={STOCK_TONES[status]} dot>
    {status}
  </Badge>
);

/** Chart colors per order status (CSS variable based so they follow the theme). */
export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: 'rgb(var(--warning))',
  Processing: 'rgb(var(--primary))',
  Shipped: 'rgb(var(--info))',
  Delivered: 'rgb(var(--success))',
  Cancelled: 'rgb(var(--danger))',
};

export const PAYMENT_STATUS_COLORS: Record<PaymentStatus, string> = {
  Paid: 'rgb(var(--success))',
  Pending: 'rgb(var(--warning))',
  Failed: 'rgb(var(--danger))',
  Refunded: 'rgb(var(--chart-8))',
};
