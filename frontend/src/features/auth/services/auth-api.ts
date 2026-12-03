import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type { AuthTokensResponse, AuthenticatedUser } from '@/lib/api/types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  organizationName?: string;
}

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<AuthTokensResponse>(API_ENDPOINTS.auth.login, payload, {
      skipAuth: true,
    }),

  register: (payload: RegisterPayload) =>
    apiClient.post<AuthTokensResponse>(API_ENDPOINTS.auth.register, payload, {
      skipAuth: true,
    }),

  refresh: () =>
    apiClient.post<AuthTokensResponse>(
      API_ENDPOINTS.auth.refresh,
      {},
      { skipAuth: true, skipRefresh: true },
    ),

  logout: (allSessions = false) =>
    apiClient.post<{ revoked: boolean }>(
      API_ENDPOINTS.auth.logout,
      { allSessions },
      { skipRefresh: true },
    ),

  getMe: () => apiClient.get<AuthenticatedUser>(API_ENDPOINTS.auth.me),
};
