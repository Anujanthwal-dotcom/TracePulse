import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/error-handler';
import { useAuthStore } from '@/stores/auth-store';
import { authApi, type LoginPayload, type RegisterPayload } from '../services/auth-api';

export function useAuth() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const activeOrganizationId = useAuthStore((state) => state.activeOrganizationId);
  const setActiveOrganizationId = useAuthStore((state) => state.setActiveOrganizationId);

  return {
    status,
    user,
    isAuthenticated: status === 'authenticated' && user !== null,
    isInitializing: status === 'initializing',
    activeOrganizationId,
    setActiveOrganizationId,
  };
}

export function useLoginMutation() {
  const setSession = useAuthStore((state) => state.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (data) => {
      setSession(data.accessToken, data.user);
      queryClient.clear();
    },
  });
}

export function useRegisterMutation() {
  const setSession = useAuthStore((state) => state.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (data) => {
      setSession(data.accessToken, data.user);
      queryClient.clear();
    },
  });
}

export function useLogoutMutation() {
  const clearSession = useAuthStore((state) => state.clearSession);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { toast } = useToast();

  return useMutation<{ revoked: boolean }, Error, boolean>({
    mutationFn: (allSessions: boolean) => authApi.logout(allSessions),
    onSuccess: (_data, allSessions) => {
      clearSession();
      queryClient.clear();
      toast({
        title: allSessions ? 'Signed out of all sessions' : 'Signed out',
        variant: 'info',
      });
      void navigate('/login', { replace: true });
    },
    onError: (error) => {
      // Clear local session regardless so user is never stuck logged in
      clearSession();
      queryClient.clear();
      const apiError = normalizeApiError(error);
      toast({
        title: 'Session ended',
        description: apiError.message,
        variant: 'info',
      });
      void navigate('/login', { replace: true });
    },
  });
}
