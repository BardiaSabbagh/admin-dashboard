import type { SessionUser } from '@/stores/authStore';
import { env } from '@/services/api/env';
import { http } from '@/services/api/client';
import { ApiError, getDb, respond } from '@/services/mock/db';

export const DEMO_EMAIL = 'alex.morgan@example.com';

export interface AuthService {
  /**
   * DEMO ONLY: the mock accepts any non-empty password for an existing, active staff account.
   * No password is checked, hashed or stored. Replace with a real identity provider.
   */
  login(email: string, password: string): Promise<SessionUser>;
}

export const mockAuthService: AuthService = {
  login: (email, password) =>
    respond(() => {
      if (!password) throw new ApiError('Password is required.', 422, 'password');
      const user = getDb().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user) throw new ApiError('No account found with that email.', 401, 'email');
      if (user.role === 'Customer') throw new ApiError('Only Admin and Manager accounts can access the dashboard.', 403, 'email');
      if (user.status !== 'Active') throw new ApiError(`This account is ${user.status.toLowerCase()}.`, 403, 'email');
      const { id, firstName, lastName, phone, avatar, role } = user;
      return { id, firstName, lastName, email: user.email, phone, avatar, role };
    }, 500),
};

export const restAuthService: AuthService = {
  login: (email, password) => http('post', '/auth/login', { data: { email, password } }),
};

export const authService: AuthService = env.useMockApi ? mockAuthService : restAuthService;
