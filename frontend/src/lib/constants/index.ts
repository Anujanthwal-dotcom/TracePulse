export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:8000/api/v1'
).replace(/\/+$/, '');

export const SEVERITY_BADGE_MAP: Record<string, 'neutral' | 'blue' | 'amber' | 'red'> = {
  TRACE: 'neutral',
  DEBUG: 'neutral',
  INFO: 'blue',
  WARN: 'amber',
  ERROR: 'red',
  FATAL: 'red',
  LOW: 'neutral',
  MEDIUM: 'blue',
  HIGH: 'amber',
  CRITICAL: 'red',
};

export const INCIDENT_STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open',
  ACKNOWLEDGED: 'Acknowledged',
  INVESTIGATING: 'Investigating',
  RESOLVED: 'Resolved',
};

const SERIES_COLORS = ['#F54E00', '#1D4ED8', '#217A4B', '#BE26C9', '#6D28D9', '#0891B2'];

export function getSeriesColor(index = 0): string {
  return SERIES_COLORS[index % SERIES_COLORS.length];
}
