import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/error-handler';
import { useAuthStore } from '@/stores/auth-store';
import { settingsApi } from '../services/settings-api';

export const settingsKeys = {
  profile: () => ['users', 'me'] as const,
  organizations: () => ['organizations', 'list'] as const,
  members: (orgId: string) => ['organizations', 'members', orgId] as const,
};

export function useUserProfile() {
  return useQuery({
    queryKey: settingsKeys.profile(),
    queryFn: ({ signal }) => settingsApi.getProfile(signal),
  });
}

export function useOrganizations() {
  return useQuery({
    queryKey: settingsKeys.organizations(),
    queryFn: ({ signal }) => settingsApi.listOrganizations(signal),
  });
}

export function useOrganizationMembers(organizationId: string | null) {
  return useQuery({
    queryKey: settingsKeys.members(organizationId ?? ''),
    queryFn: ({ signal }) => settingsApi.listOrganizationMembers(organizationId!, signal),
    enabled: Boolean(organizationId),
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((state) => state.setUser);
  const { toast } = useToast();

  return useMutation({
    mutationFn: (name: string) => settingsApi.updateProfile(name),
    onSuccess: (profile) => {
      setUser({
        id: profile.id,
        email: profile.email,
        name: profile.name,
        memberships: profile.memberships.map((m) => ({
          organizationId: m.organizationId,
          role: m.role,
        })),
      });
      void queryClient.invalidateQueries({ queryKey: settingsKeys.profile() });
      toast({
        title: 'Profile updated',
        description: 'Your account display name has been saved.',
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Failed to update profile',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useCreateOrganizationMutation() {
  const queryClient = useQueryClient();
  const setActiveOrganizationId = useAuthStore((state) => state.setActiveOrganizationId);
  const { toast } = useToast();

  return useMutation({
    mutationFn: (payload: { name: string; slug?: string }) =>
      settingsApi.createOrganization(payload),
    onSuccess: (org) => {
      setActiveOrganizationId(org.id);
      void queryClient.invalidateQueries({ queryKey: settingsKeys.organizations() });
      void queryClient.invalidateQueries({ queryKey: settingsKeys.profile() });
      toast({
        title: 'Workspace created',
        description: `Switched active workspace to ${org.name}.`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to create organization',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}
