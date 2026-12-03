import { apiClient } from '@/lib/api/client';
import { API_ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AlertRule,
  AlertSeverity,
  ApiKeyCreated,
  ApiKeySummary,
  ApplicationSummary,
  Incident,
  IncidentStatus,
  LogRecord,
  MetricSample,
  OverviewMetrics,
  PaginatedResponse,
  ProjectSummary,
  ServiceHealth,
  TraceSpan,
  TraceSummary,
} from '@/lib/api/types';

export const observabilityApi = {
  getOverview: (signal?: AbortSignal) =>
    apiClient.get<OverviewMetrics>(API_ENDPOINTS.services.overview, { signal }),

  listServices: (signal?: AbortSignal) =>
    apiClient.get<ServiceHealth[]>(API_ENDPOINTS.services.list, { signal }),

  listProjects: (signal?: AbortSignal) =>
    apiClient.get<ProjectSummary[]>(API_ENDPOINTS.projects.list, { signal }),

  createProject: (payload: { name: string; description?: string }) =>
    apiClient.post<ProjectSummary>(API_ENDPOINTS.projects.list, payload),

  listApplications: (signal?: AbortSignal) =>
    apiClient.get<ApplicationSummary[]>(API_ENDPOINTS.applications.list, { signal }),

  createApplication: (payload: {
    projectId: string;
    name: string;
    serviceName: string;
    environment: string;
    language?: string;
  }) => apiClient.post<ApplicationSummary>(API_ENDPOINTS.applications.list, payload),

  listApiKeys: (applicationId: string, signal?: AbortSignal) =>
    apiClient.get<ApiKeySummary[]>(API_ENDPOINTS.apiKeys.list, {
      params: { applicationId },
      signal,
    }),

  createApiKey: (payload: { applicationId: string; name: string }) =>
    apiClient.post<ApiKeyCreated>(API_ENDPOINTS.apiKeys.list, payload),

  revokeApiKey: (keyId: string) =>
    apiClient.delete<{ revoked: boolean }>(API_ENDPOINTS.apiKeys.revoke(keyId)),

  listLogs: (params?: { serviceName?: string; severity?: string; search?: string }, signal?: AbortSignal) =>
    apiClient.get<PaginatedResponse<LogRecord>>(API_ENDPOINTS.logs.list, { params, signal }),

  listMetrics: (params?: { serviceName?: string; name?: string }, signal?: AbortSignal) =>
    apiClient.get<PaginatedResponse<MetricSample>>(API_ENDPOINTS.metrics.list, { params, signal }),

  listTraces: (params?: { serviceName?: string; statusCode?: string }, signal?: AbortSignal) =>
    apiClient.get<PaginatedResponse<TraceSummary>>(API_ENDPOINTS.traces.list, { params, signal }),

  getTraceSpans: (traceId: string, signal?: AbortSignal) =>
    apiClient.get<TraceSpan[]>(API_ENDPOINTS.traces.detail(traceId), { signal }),

  listAlerts: (signal?: AbortSignal) =>
    apiClient.get<AlertRule[]>(API_ENDPOINTS.alerts.list, { signal }),

  createAlertRule: (payload: {
    applicationId?: string;
    name: string;
    description?: string;
    metricName: string;
    conditionOperator: string;
    threshold: number;
    windowMinutes: number;
    severity: AlertSeverity;
    isEnabled?: boolean;
  }) => apiClient.post<AlertRule>(API_ENDPOINTS.alerts.list, payload),

  updateAlertRule: (
    ruleId: string,
    payload: {
      name?: string;
      description?: string;
      threshold?: number;
      windowMinutes?: number;
      severity?: AlertSeverity;
      isEnabled?: boolean;
    },
  ) => apiClient.patch<AlertRule>(API_ENDPOINTS.alerts.detail(ruleId), payload),

  deleteAlertRule: (ruleId: string) =>
    apiClient.delete<{ deleted: boolean }>(API_ENDPOINTS.alerts.detail(ruleId)),

  listIncidents: (params?: { status?: string }, signal?: AbortSignal) =>
    apiClient.get<PaginatedResponse<Incident>>(API_ENDPOINTS.incidents.list, { params, signal }),

  createIncident: (payload: {
    title: string;
    summary?: string;
    serviceName?: string;
    severity: AlertSeverity;
  }) => apiClient.post<Incident>(API_ENDPOINTS.incidents.list, payload),

  updateIncident: (
    incidentId: string,
    payload: {
      status?: IncidentStatus;
      severity?: AlertSeverity;
      summary?: string;
      rootCauseSummary?: string;
    },
  ) => apiClient.patch<Incident>(API_ENDPOINTS.incidents.detail(incidentId), payload),
};
