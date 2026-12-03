import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useToast } from '@/hooks';
import { normalizeApiError } from '@/lib/api/error-handler';
import type { AlertSeverity, IncidentStatus } from '@/lib/api/types';
import { observabilityApi } from '../services/observability-api';

export const observabilityKeys = {
  overview: (orgId: string | null) => ['observability', 'overview', orgId] as const,
  services: (orgId: string | null) => ['observability', 'services', orgId] as const,
  projects: (orgId: string | null) => ['observability', 'projects', orgId] as const,
  applications: (orgId: string | null) => ['observability', 'applications', orgId] as const,
  apiKeys: (orgId: string | null, applicationId: string | null) =>
    ['observability', 'api-keys', orgId, applicationId] as const,
  logs: (orgId: string | null, filters?: Record<string, string | undefined>) =>
    ['observability', 'logs', orgId, filters] as const,
  metrics: (orgId: string | null, filters?: Record<string, string | undefined>) =>
    ['observability', 'metrics', orgId, filters] as const,
  traces: (orgId: string | null, filters?: Record<string, string | undefined>) =>
    ['observability', 'traces', orgId, filters] as const,
  traceSpans: (orgId: string | null, traceId: string | null) =>
    ['observability', 'trace-spans', orgId, traceId] as const,
  alerts: (orgId: string | null) => ['observability', 'alerts', orgId] as const,
  incidents: (orgId: string | null, status?: string) =>
    ['observability', 'incidents', orgId, status] as const,
};

export function useOverviewMetrics() {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.overview(activeOrganizationId),
    queryFn: ({ signal }) => observabilityApi.getOverview(signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useServicesList() {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.services(activeOrganizationId),
    queryFn: ({ signal }) => observabilityApi.listServices(signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useProjectsList() {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.projects(activeOrganizationId),
    queryFn: ({ signal }) => observabilityApi.listProjects(signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useApplicationsList() {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.applications(activeOrganizationId),
    queryFn: ({ signal }) => observabilityApi.listApplications(signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useApiKeysList(applicationId: string | null) {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.apiKeys(activeOrganizationId, applicationId),
    queryFn: ({ signal }) => observabilityApi.listApiKeys(applicationId!, signal),
    enabled: Boolean(activeOrganizationId && applicationId),
  });
}

export function useCreateProjectMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (payload: { name: string; description?: string }) =>
      observabilityApi.createProject(payload),
    onSuccess: (project) => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.projects(activeOrganizationId),
      });
      toast({
        title: 'Project created',
        description: `Project "${project.name}" is ready.`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to create project',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useCreateApplicationMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (payload: {
      projectId: string;
      name: string;
      serviceName: string;
      environment: string;
      language?: string;
    }) => observabilityApi.createApplication(payload),
    onSuccess: (app) => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.applications(activeOrganizationId),
      });
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.overview(activeOrganizationId),
      });
      toast({
        title: 'Service registered',
        description: `"${app.name}" (${app.serviceName}) has been registered in ${app.environment}.`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to register service',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useCreateApiKeyMutation(applicationId: string | null) {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (payload: { applicationId: string; name: string }) =>
      observabilityApi.createApiKey(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.apiKeys(activeOrganizationId, applicationId),
      });
      toast({
        title: 'API key issued',
        description: 'Copy your ingestion key now — it will not be shown again.',
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to issue API key',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useRevokeApiKeyMutation(applicationId: string | null) {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (keyId: string) => observabilityApi.revokeApiKey(keyId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.apiKeys(activeOrganizationId, applicationId),
      });
      toast({
        title: 'API key revoked',
        description: 'Telemetry using this key will no longer be accepted.',
        variant: 'info',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to revoke API key',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useLogsList(filters?: { serviceName?: string; severity?: string; search?: string }) {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.logs(activeOrganizationId, filters),
    queryFn: ({ signal }) => observabilityApi.listLogs(filters, signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useMetricsList(filters?: { serviceName?: string; name?: string }) {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.metrics(activeOrganizationId, filters),
    queryFn: ({ signal }) => observabilityApi.listMetrics(filters, signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useTracesList(filters?: { serviceName?: string; statusCode?: string }) {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.traces(activeOrganizationId, filters),
    queryFn: ({ signal }) => observabilityApi.listTraces(filters, signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useTraceSpans(traceId: string | null) {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.traceSpans(activeOrganizationId, traceId),
    queryFn: ({ signal }) => observabilityApi.getTraceSpans(traceId!, signal),
    enabled: Boolean(activeOrganizationId && traceId),
  });
}

export function useAlertsList() {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.alerts(activeOrganizationId),
    queryFn: ({ signal }) => observabilityApi.listAlerts(signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useCreateAlertRuleMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (payload: {
      applicationId?: string;
      name: string;
      description?: string;
      metricName: string;
      conditionOperator: string;
      threshold: number;
      windowMinutes: number;
      severity: AlertSeverity;
      isEnabled?: boolean;
    }) => observabilityApi.createAlertRule(payload),
    onSuccess: (rule) => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.alerts(activeOrganizationId),
      });
      toast({
        title: 'Alert rule created',
        description: `"${rule.name}" is now active.`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to create alert rule',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useUpdateAlertRuleMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      ruleId,
      payload,
    }: {
      ruleId: string;
      payload: {
        name?: string;
        description?: string;
        threshold?: number;
        windowMinutes?: number;
        severity?: AlertSeverity;
        isEnabled?: boolean;
      };
    }) => observabilityApi.updateAlertRule(ruleId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.alerts(activeOrganizationId),
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to update alert rule',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useDeleteAlertRuleMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (ruleId: string) => observabilityApi.deleteAlertRule(ruleId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: observabilityKeys.alerts(activeOrganizationId),
      });
      toast({
        title: 'Alert rule deleted',
        description: 'The rule will no longer evaluate telemetry.',
        variant: 'info',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to delete alert rule',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useIncidentsList(status?: string) {
  const { activeOrganizationId } = useAuth();
  return useQuery({
    queryKey: observabilityKeys.incidents(activeOrganizationId, status),
    queryFn: ({ signal }) => observabilityApi.listIncidents({ status }, signal),
    enabled: Boolean(activeOrganizationId),
  });
}

export function useCreateIncidentMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (payload: {
      title: string;
      summary?: string;
      serviceName?: string;
      severity: AlertSeverity;
    }) => observabilityApi.createIncident(payload),
    onSuccess: (incident) => {
      void queryClient.invalidateQueries({
        queryKey: ['observability', 'incidents', activeOrganizationId],
      });
      toast({
        title: 'Incident opened',
        description: `"${incident.title}" has been created.`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to create incident',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}

export function useUpdateIncidentMutation() {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useAuth();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({
      incidentId,
      payload,
    }: {
      incidentId: string;
      payload: {
        status?: IncidentStatus;
        severity?: AlertSeverity;
        summary?: string;
        rootCauseSummary?: string;
      };
    }) => observabilityApi.updateIncident(incidentId, payload),
    onSuccess: (incident) => {
      void queryClient.invalidateQueries({
        queryKey: ['observability', 'incidents', activeOrganizationId],
      });
      toast({
        title: 'Incident updated',
        description: `Status is now ${incident.status}.`,
        variant: 'success',
      });
    },
    onError: (error) => {
      toast({
        title: 'Unable to update incident',
        description: normalizeApiError(error).message,
        variant: 'error',
      });
    },
  });
}
