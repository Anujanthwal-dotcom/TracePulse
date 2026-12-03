import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type { OrganizationMember, OrganizationSummary, UserProfile } from '@/lib/api/types';

export const settingsApi = {
  getProfile: (signal?: AbortSignal) =>
    apiClient.get<UserProfile>(API_ENDPOINTS.users.me, { signal }),

  updateProfile: (name: string) => apiClient.patch<UserProfile>(API_ENDPOINTS.users.me, { name }),

  listOrganizations: (signal?: AbortSignal) =>
    apiClient.get<OrganizationSummary[]>(API_ENDPOINTS.organizations.list, { signal }),

  createOrganization: (payload: { name: string; slug?: string }) =>
    apiClient.post<OrganizationSummary>(API_ENDPOINTS.organizations.list, payload),

  listOrganizationMembers: (organizationId: string, signal?: AbortSignal) =>
    apiClient.get<OrganizationMember[]>(API_ENDPOINTS.organizations.members(organizationId), {
      signal,
    }),
};
