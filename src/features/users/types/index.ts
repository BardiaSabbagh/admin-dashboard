import type { Address, ListParams, User, UserRole, UserStatus } from '@/types';

export type { User, UserRole, UserStatus } from '@/types';

export type UserSortKey = 'name' | 'email' | 'phone' | 'role' | 'status' | 'registrationDate' | 'totalOrders' | 'totalSpent';

export interface UserListParams extends ListParams<UserSortKey> {
  role?: UserRole | 'all';
  status?: UserStatus | 'all';
}

export interface UserInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar: string;
  role: UserRole;
  status: UserStatus;
  address: Address;
}

export type UserDetail = User;
