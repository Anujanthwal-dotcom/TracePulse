import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AiInvestigationRequest,
  AiInvestigationSubmitResponse,
  PaginatedResponse,
} from '@/lib/api/types';

export const aiInvestigationApi = {
  submitInvestigation: (payload: {
    question: string;
    serviceName: string;
    organizationId?: string;
    incidentId?: string;
  }) => apiClient.post<AiInvestigationSubmitResponse>(API_ENDPOINTS.ai.investigate, payload),

  listRequests: (
    params?: { organizationId?: string; page?: number; limit?: number },
    signal?: AbortSignal,
  ) =>
    apiClient.get<PaginatedResponse<AiInvestigationRequest>>(API_ENDPOINTS.ai.requests, {
      params,
      signal,
    }),

  getRequestById: (id: string, signal?: AbortSignal) =>
    apiClient.get<AiInvestigationRequest>(API_ENDPOINTS.ai.request(id), { signal }),
};
