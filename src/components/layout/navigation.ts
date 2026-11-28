import { BarChart3, LayoutDashboard, Package, Settings, ShoppingCart, Users, type LucideIcon } from 'lucide-react';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Users', to: '/users', icon: Users },
  { label: 'Orders', to: '/orders', icon: ShoppingCart },
  { label: 'Products', to: '/products', icon: Package },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export function titleForPath(pathname: string) {
  const match = NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
  return match?.label ?? 'Not found';
}
