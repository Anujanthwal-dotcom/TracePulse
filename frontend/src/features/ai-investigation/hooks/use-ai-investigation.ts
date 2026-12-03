import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { aiInvestigationApi } from '../services/ai-api';

export const aiInvestigationKeys = {
  history: (orgId: string | null) => ['ai-investigation', 'history', orgId] as const,
  detail: (id: string | null) => ['ai-investigation', 'detail', id] as const,
};

export function useInvestigationHistory(organizationId: string | null) {
  return useQuery({
    queryKey: aiInvestigationKeys.history(organizationId),
    queryFn: ({ signal }) =>
      aiInvestigationApi.listRequests(
        { organizationId: organizationId ?? undefined, page: 1, limit: 30 },
        signal,
      ),
    enabled: Boolean(organizationId),
  });
}

export function useInvestigationStatus(requestId: string | null) {
  return useQuery({
    queryKey: aiInvestigationKeys.detail(requestId),
    queryFn: ({ signal }) => aiInvestigationApi.getRequestById(requestId!, signal),
    enabled: Boolean(requestId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'SUCCEEDED' || status === 'FAILED') {
        return false;
      }
      return 1500;
    },
  });
}

export function useSubmitInvestigationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      question: string;
      serviceName: string;
      organizationId?: string;
      incidentId?: string;
    }) => aiInvestigationApi.submitInvestigation(payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: aiInvestigationKeys.history(variables.organizationId ?? null),
      });
    },
  });
}
