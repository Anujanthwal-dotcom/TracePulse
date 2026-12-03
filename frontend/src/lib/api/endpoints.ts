export const API_ENDPOINTS = {
  health: {
    live: '/health',
    ready: '/health/ready',
  },
  auth: {
    register: '/auth/register',
    login: '/auth/login',
    refresh: '/auth/refresh',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  users: {
    me: '/users/me',
  },
  organizations: {
    list: '/organizations',
    detail: (organizationId: string) => `/organizations/${organizationId}`,
    members: (organizationId: string) => `/organizations/${organizationId}/members`,
  },
  projects: {
    list: '/projects',
    detail: (id: string) => `/projects/${id}`,
  },
  applications: {
    list: '/applications',
    detail: (id: string) => `/applications/${id}`,
  },
  apiKeys: {
    list: '/api-keys',
    revoke: (id: string) => `/api-keys/${id}`,
  },
  telemetry: {
    ingest: '/telemetry/ingest',
  },
  logs: {
    list: '/logs',
  },
  metrics: {
    list: '/metrics',
  },
  traces: {
    list: '/traces',
    detail: (traceId: string) => `/traces/${traceId}`,
  },
  services: {
    overview: '/services/overview',
    list: '/services',
  },
  alerts: {
    list: '/alerts',
    detail: (id: string) => `/alerts/${id}`,
  },
  incidents: {
    list: '/incidents',
    detail: (id: string) => `/incidents/${id}`,
  },
  ai: {
    investigate: '/ai/investigate',
    requests: '/ai/requests',
    request: (id: string) => `/ai/requests/${id}`,
  },
} as const;
