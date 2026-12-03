import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@/stores/auth-store';
import { apiClient, buildQueryString } from './client';
import { ApiError, normalizeApiError } from './error-handler';

describe('API client & error normalization', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'initial-access-token',
      user: {
        id: 'u1',
        email: 'user@example.com',
        name: 'User',
        memberships: [{ organizationId: 'org-1', role: 'OWNER' }],
      },
      activeOrganizationId: 'org-1',
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('serializes query parameters cleanly', () => {
    expect(
      buildQueryString({
        page: 2,
        search: 'typescript',
        skills: ['python', 'postgresql'],
        empty: '',
        undef: undefined,
      }),
    ).toBe('?page=2&search=typescript&skills=python%2Cpostgresql');
  });

  it('attaches bearer token, org header, and refreshes automatically on 401', async () => {
    const fetchMock = vi
      .fn()
      // 1. Initial call returns 401
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ statusCode: 401, message: 'Expired' }), { status: 401 }),
      )
      // 2. Refresh cookie call succeeds
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            accessToken: 'fresh-access-token',
            refreshToken: 'rotated',
            tokenType: 'Bearer',
            expiresIn: 900,
            user: {
              id: 'u1',
              email: 'user@example.com',
              name: 'User',
              memberships: [{ organizationId: 'org-1', role: 'OWNER' }],
            },
          }),
          { status: 200 },
        ),
      )
      // 3. Retry succeeds with new token
      .mockResolvedValueOnce(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await apiClient.get<{ ok: boolean }>('/jobs');
    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const firstCallInit = fetchMock.mock.calls[0][1] as RequestInit;
    expect(firstCallInit.credentials).toBe('include');
    const firstHeaders = firstCallInit.headers as Headers;
    expect(firstHeaders.get('Authorization')).toBe('Bearer initial-access-token');
    expect(firstHeaders.get('X-Organization-Id')).toBe('org-1');

    const retryHeaders = (fetchMock.mock.calls[2][1] as RequestInit).headers as Headers;
    expect(retryHeaders.get('Authorization')).toBe('Bearer fresh-access-token');
    expect(useAuthStore.getState().accessToken).toBe('fresh-access-token');
  });

  it('normalizes ApiError details cleanly', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          statusCode: 400,
          error: 'Bad Request',
          message: 'Validation failed',
          details: ['email must be valid'],
          correlationId: 'corr-abc',
        }),
        { status: 400 },
      ),
    ) as unknown as typeof fetch;

    await expect(apiClient.get('/jobs')).rejects.toBeInstanceOf(ApiError);
    const err = normalizeApiError(new Error('Network down'));
    expect(err.statusCode).toBe(0);
    expect(err.message).toBe('Network down');
  });
});
