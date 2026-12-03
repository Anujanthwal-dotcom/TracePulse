export type OrganizationRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type LogSeverity = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'INVESTIGATING' | 'RESOLVED';
export type InvestigationStatus = 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiErrorPayload {
  statusCode: number;
  error: string;
  message: string;
  details?: string[];
  correlationId?: string;
  timestamp: string;
  path: string;
}

export interface OrganizationMembershipSummary {
  organizationId: string;
  role: OrganizationRole;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  memberships: OrganizationMembershipSummary[];
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: AuthenticatedUser;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  memberships: Array<{
    organizationId: string;
    organizationName: string;
    organizationSlug: string;
    role: OrganizationRole;
  }>;
}

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: OrganizationRole;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  id: string;
  userId: string;
  role: OrganizationRole;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

export interface ProjectSummary {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationSummary {
  id: string;
  organizationId: string;
  projectId: string;
  name: string;
  slug: string;
  environment: string;
  serviceName: string;
  language: string | null;
  metadataJson?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeySummary {
  id: string;
  organizationId: string;
  applicationId: string;
  name: string;
  keyPrefix: string;
  isActive: boolean;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface ApiKeyCreated extends ApiKeySummary {
  rawKey: string;
}

export interface OverviewMetrics {
  totalApplications: number;
  activeServices: number;
  openIncidents: number;
  errorRatePercent: number;
  p95LatencyMs: number;
  logsLast24h: number;
  tracesLast24h: number;
}

export interface ServiceHealth {
  serviceName: string;
  environment: string;
  requestRate: number;
  errorRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  p99LatencyMs: number;
  status: string;
  dependencies: string[];
  updatedAt: string | null;
}

export interface LogRecord {
  id: string;
  organizationId: string;
  applicationId: string | null;
  serviceName: string;
  environment: string;
  severity: LogSeverity | string;
  body: string;
  traceId: string | null;
  spanId: string | null;
  attributes?: Record<string, unknown> | null;
  timestamp: string;
}

export interface MetricSample {
  id: string;
  organizationId: string;
  applicationId: string | null;
  serviceName: string;
  environment: string;
  name: string;
  metricType: string;
  value: number;
  unit: string | null;
  attributes?: Record<string, unknown> | null;
  timestamp: string;
}

export interface TraceSummary {
  traceId: string;
  rootService: string;
  rootOperation: string;
  spanCount: number;
  errorCount: number;
  durationMs: number;
  startTime: string;
}

export interface TraceSpan {
  id: string;
  organizationId: string;
  applicationId: string | null;
  traceId: string;
  spanId: string;
  parentSpanId: string | null;
  serviceName: string;
  operationName: string;
  kind: string;
  statusCode: string;
  durationMs: number;
  attributes?: Record<string, unknown> | null;
  startTime: string;
  endTime: string;
}

export interface AlertRule {
  id: string;
  organizationId: string;
  applicationId: string | null;
  name: string;
  description: string | null;
  metricName: string;
  conditionOperator: string;
  threshold: number;
  windowMinutes: number;
  severity: AlertSeverity | string;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IncidentEvent {
  id: string;
  incidentId: string;
  eventType: string;
  message: string;
  metadataJson?: Record<string, unknown> | null;
  createdAt: string;
}

export interface Incident {
  id: string;
  organizationId: string;
  alertRuleId: string | null;
  title: string;
  summary: string | null;
  serviceName: string | null;
  severity: AlertSeverity | string;
  status: IncidentStatus | string;
  rootCauseSummary: string | null;
  startedAt: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  events: IncidentEvent[];
}

export interface AiInvestigationResultData {
  serviceName?: string | null;
  columns: string[];
  rows: Array<Record<string, unknown>>;
  rowCount: number;
  sampleLogs?: Array<Record<string, unknown>>;
  sampleSpans?: Array<Record<string, unknown>>;
}

export interface AiInvestigationRequest {
  id: string;
  organizationId: string;
  userId: string;
  incidentId: string | null;
  question: string;
  status: InvestigationStatus;
  correlationId: string | null;
  answerSummary: string | null;
  evidenceSummary: string | null;
  resultData?: AiInvestigationResultData | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface AiInvestigationSubmitResponse {
  request: AiInvestigationRequest;
  jobId: string | null;
}

export interface ReadinessHealthResponse {
  status: 'ok' | 'degraded' | 'down';
  service: string;
  timestamp: string;
  checks?: {
    postgres: 'up' | 'down';
    redis: 'up' | 'down';
  };
}
