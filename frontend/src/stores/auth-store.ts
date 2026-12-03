import { create } from 'zustand';
import type { AuthenticatedUser } from '@/lib/api/types';

export type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

interface AuthState {
  status: AuthStatus;
  accessToken: string | null;
  user: AuthenticatedUser | null;
  activeOrganizationId: string | null;
  setSession: (accessToken: string, user: AuthenticatedUser) => void;
  setUser: (user: AuthenticatedUser) => void;
  setActiveOrganizationId: (organizationId: string) => void;
  setUnauthenticated: () => void;
  clearSession: () => void;
}

/**
 * Strictly in-memory authentication store.
 * Access tokens are never persisted to localStorage or sessionStorage;
 * refresh tokens live exclusively in backend-managed HttpOnly cookies.
 */
export const useAuthStore = create<AuthState>((set) => ({
  status: 'initializing',
  accessToken: null,
  user: null,
  activeOrganizationId: null,
  setSession: (accessToken, user) =>
    set((state) => {
      const currentOrgValid = user.memberships.some(
        (m) => m.organizationId === state.activeOrganizationId,
      );
      const nextOrgId = currentOrgValid
        ? state.activeOrganizationId
        : (user.memberships[0]?.organizationId ?? null);

      return {
        status: 'authenticated',
        accessToken,
        user,
        activeOrganizationId: nextOrgId,
      };
    }),
  setUser: (user) =>
    set((state) => ({
      user,
      activeOrganizationId:
        state.activeOrganizationId ?? user.memberships[0]?.organizationId ?? null,
    })),
  setActiveOrganizationId: (organizationId) => set({ activeOrganizationId: organizationId }),
  setUnauthenticated: () =>
    set({
      status: 'unauthenticated',
      accessToken: null,
      user: null,
      activeOrganizationId: null,
    }),
  clearSession: () =>
    set({
      status: 'unauthenticated',
      accessToken: null,
      user: null,
      activeOrganizationId: null,
    }),
}));
