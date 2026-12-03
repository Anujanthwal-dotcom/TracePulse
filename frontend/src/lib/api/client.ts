import { API_BASE_URL } from '@/lib/constants';
import { useAuthStore } from '@/stores/auth-store';
import { API_ENDPOINTS } from './endpoints';
import { parseErrorResponse } from './error-handler';
import type { AuthTokensResponse } from './types';

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | string[] | undefined | null>;
  body?: unknown;
  skipAuth?: boolean;
  skipRefresh?: boolean;
}

let inFlightRefresh: Promise<string | null> | null = null;

export function buildQueryString(
  params?: Record<string, string | number | boolean | string[] | undefined | null>,
): string {
  if (!params) {
    return '';
  }
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }
    if (Array.isArray(value)) {
      if (value.length > 0) {
        searchParams.set(key, value.join(','));
      }
      continue;
    }
    searchParams.set(key, String(value));
  }
  const serialized = searchParams.toString();
  return serialized ? `?${serialized}` : '';
}

export async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.auth.refresh}`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        useAuthStore.getState().clearSession();
        return null;
      }
      const data = (await response.json()) as AuthTokensResponse;
      useAuthStore.getState().setSession(data.accessToken, data.user);
      return data.accessToken;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

async function performRequest<T>(
  path: string,
  options: RequestOptions = {},
  isRetry = false,
): Promise<T> {
  const { params, body, headers, skipAuth = false, skipRefresh = false, ...rest } = options;
  const queryString = buildQueryString(params);
  const url = `${API_BASE_URL}${path}${queryString}`;

  const authState = useAuthStore.getState();
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (!skipAuth && authState.accessToken) {
    requestHeaders.set('Authorization', `Bearer ${authState.accessToken}`);
  }
  if (!skipAuth && authState.activeOrganizationId) {
    requestHeaders.set('X-Organization-Id', authState.activeOrganizationId);
  }

  const response = await fetch(url, {
    ...rest,
    credentials: 'include',
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (
    response.status === 401 &&
    !isRetry &&
    !skipAuth &&
    !skipRefresh &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      return performRequest<T>(path, options, true);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) =>
    performRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    performRequest<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    performRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    performRequest<T>(path, { ...options, method: 'DELETE' }),
};
