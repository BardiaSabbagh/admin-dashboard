import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@/types';

/**
 * DEMO AUTHENTICATION ONLY.
 * The "session" is a flag in localStorage — there is no token, no server verification and no
 * password storage. Frontend role checks are cosmetic; real authorization must be enforced by a backend.
 */
export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  avatar: string;
  role: UserRole;
}

interface AuthState {
  user: SessionUser | null;
  login: (user: SessionUser) => void;
  logout: () => void;
  updateProfile: (patch: Partial<SessionUser>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
      updateProfile: (patch) => set((s) => (s.user ? { user: { ...s.user, ...patch } } : s)),
    }),
    { name: 'cad-session' },
  ),
);
