export type HealthState = 'ok' | 'degraded' | 'down';

export interface HealthCheckResponse {
  status: HealthState;
  service: string;
  timestamp: string;
}

export interface ApiMeta {
  timestamp: string;
  requestId?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: ApiMeta;
}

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

export type OrganizationRole = 'OWNER' | 'ADMIN' | 'MEMBER';
export type LogSeverity = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'OPEN' | 'ACKNOWLEDGED' | 'INVESTIGATING' | 'RESOLVED';
export type InvestigationStatus = 'PENDING' | 'PROCESSING' | 'SUCCEEDED' | 'FAILED';
