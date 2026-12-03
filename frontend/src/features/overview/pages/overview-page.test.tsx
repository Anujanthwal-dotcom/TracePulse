import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ServiceDetailPage } from '@/features/services/pages/service-detail-page';
import { useAuthStore } from '@/stores/auth-store';
import { observabilityApi } from '../services/observability-api';
import { OverviewPage } from './overview-page';

function renderOverviewFlow(initialEntry = '/overview') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/overview" element={<OverviewPage />} />
          <Route path="/overview/:serviceName" element={<ServiceDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('OverviewPage and ServiceDetailPage flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'token',
      user: {
        id: 'u1',
        email: 'sre@tracepulse.dev',
        name: 'SRE Lead',
        memberships: [{ organizationId: 'org-1', role: 'OWNER' }],
      },
      activeOrganizationId: 'org-1',
    });
  });

  it('shows a single Register New Service button and no aggregate KPI cards when empty', async () => {
    vi.spyOn(observabilityApi, 'listApplications').mockResolvedValue([]);
    vi.spyOn(observabilityApi, 'listServices').mockResolvedValue([]);
    vi.spyOn(observabilityApi, 'listProjects').mockResolvedValue([]);

    renderOverviewFlow();

    expect(await screen.findByText('No services registered yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Register New Service/i })).toHaveLength(1);
    expect(screen.queryByText('p95 Latency')).not.toBeInTheDocument();
    expect(screen.queryByText('Error Rate')).not.toBeInTheDocument();
  });

  it('lists registered services on overview and opens service-specific telemetry on click', async () => {
    const user = userEvent.setup();
    vi.spyOn(observabilityApi, 'listProjects').mockResolvedValue([
      {
        id: 'proj-1',
        organizationId: 'org-1',
        name: 'Core Platform',
        slug: 'core-platform',
        description: null,
        createdAt: '2026-12-03T10:00:00Z',
        updatedAt: '2026-12-03T10:00:00Z',
      },
    ]);
    vi.spyOn(observabilityApi, 'listApplications').mockResolvedValue([
      {
        id: 'app-1',
        organizationId: 'org-1',
        projectId: 'proj-1',
        name: 'Checkout API',
        slug: 'checkout-api',
        environment: 'production',
        serviceName: 'checkout-api',
        language: 'python',
        metadataJson: null,
        createdAt: '2026-12-03T10:00:00Z',
        updatedAt: '2026-12-03T10:00:00Z',
      },
    ]);
    vi.spyOn(observabilityApi, 'listServices').mockResolvedValue([
      {
        serviceName: 'checkout-api',
        environment: 'production',
        requestRate: 120,
        errorRate: 2.5,
        p50LatencyMs: 32,
        p95LatencyMs: 145,
        p99LatencyMs: 280,
        status: 'healthy',
        dependencies: [],
        updatedAt: '2026-12-03T10:00:00Z',
      },
    ]);
    const listLogsSpy = vi.spyOn(observabilityApi, 'listLogs').mockResolvedValue({
      data: [
        {
          id: 'log-1',
          organizationId: 'org-1',
          applicationId: 'app-1',
          serviceName: 'checkout-api',
          environment: 'production',
          severity: 'ERROR',
          body: 'Payment timeout for order #42',
          traceId: 'trace-1234',
          spanId: 'span-1',
          timestamp: '2026-12-03T10:00:00Z',
        },
      ],
      meta: { page: 1, limit: 50, total: 1, totalPages: 1 },
    });
    const listTracesSpy = vi.spyOn(observabilityApi, 'listTraces').mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 50, total: 0, totalPages: 1 },
    });
    const listMetricsSpy = vi.spyOn(observabilityApi, 'listMetrics').mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 1 },
    });

    renderOverviewFlow();

    expect(await screen.findByText('Checkout API')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Register New Service/i })).toHaveLength(1);
    expect(screen.queryByText('p95 Latency')).not.toBeInTheDocument();

    await user.click(screen.getByText('Checkout API'));

    expect(await screen.findByText('145 ms')).toBeInTheDocument();
    expect(screen.getByText('2.5%')).toBeInTheDocument();
    expect(screen.getByText('120 req')).toBeInTheDocument();
    expect(screen.getByText('Payment timeout for order #42')).toBeInTheDocument();

    expect(listLogsSpy).toHaveBeenCalledWith(
      { serviceName: 'checkout-api', severity: undefined, search: undefined },
      expect.any(AbortSignal),
    );
    expect(listTracesSpy).toHaveBeenCalledWith(
      { serviceName: 'checkout-api' },
      expect.any(AbortSignal),
    );
    expect(listMetricsSpy).toHaveBeenCalledWith(
      { serviceName: 'checkout-api' },
      expect.any(AbortSignal),
    );
  });
});
