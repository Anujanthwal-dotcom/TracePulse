import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { observabilityApi } from '@/features/overview/services/observability-api';
import { useAuthStore } from '@/stores/auth-store';
import { aiInvestigationApi } from '../services/ai-api';
import { AiInvestigationPage } from './ai-investigation-page';

function renderInvestigationPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AiInvestigationPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AiInvestigationPage', () => {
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
        errorRate: 4.2,
        p50LatencyMs: 30,
        p95LatencyMs: 145,
        p99LatencyMs: 280,
        status: 'healthy',
        dependencies: [],
        updatedAt: '2026-12-03T10:00:00Z',
      },
    ]);
  });

  it('requires selecting a service before submitting and queries the selected service', async () => {
    const user = userEvent.setup();
    vi.spyOn(aiInvestigationApi, 'listRequests').mockResolvedValueOnce({
      data: [],
      meta: { page: 1, limit: 30, total: 0, totalPages: 1 },
    });

    const submitSpy = vi.spyOn(aiInvestigationApi, 'submitInvestigation').mockResolvedValueOnce({
      jobId: 'job-1',
      request: {
        id: 'inv-1',
        organizationId: 'org-1',
        userId: 'u1',
        incidentId: null,
        question: 'Which service is producing the most errors?',
        status: 'PENDING',
        correlationId: 'corr-1',
        answerSummary: null,
        evidenceSummary: null,
        resultData: null,
        errorMessage: null,
        createdAt: '2026-12-03T10:00:00Z',
        updatedAt: '2026-12-03T10:00:00Z',
        completedAt: null,
      },
    });

    vi.spyOn(aiInvestigationApi, 'getRequestById').mockResolvedValueOnce({
      id: 'inv-1',
      organizationId: 'org-1',
      userId: 'u1',
      incidentId: null,
      question: 'Which service is producing the most errors?',
      status: 'SUCCEEDED',
      correlationId: 'corr-1',
      answerSummary: 'checkout-api shows a 4.2% error rate from payment gateway timeouts.',
      evidenceSummary: 'Inspected 18 error logs and 1 service health snapshot.',
      resultData: {
        serviceName: 'checkout-api',
        columns: ['service', 'status', 'error_rate'],
        rows: [{ service: 'checkout-api', status: 'degraded', error_rate: 4.2 }],
        rowCount: 1,
      },
      errorMessage: null,
      createdAt: '2026-12-03T10:00:00Z',
      updatedAt: '2026-12-03T10:00:02Z',
      completedAt: '2026-12-03T10:00:02Z',
    });

    renderInvestigationPage();

    await user.click(
      screen.getByRole('button', {
        name: /which service is producing the most errors\?/i,
      }),
    );

    const submitButton = screen.getByRole('button', { name: /start investigation/i });
    expect(submitButton).toBeDisabled();
    expect(submitSpy).not.toHaveBeenCalled();

    const serviceTrigger = screen.getByRole('combobox', { name: /target service/i });
    await waitFor(() => expect(serviceTrigger).toBeEnabled());
    await user.click(serviceTrigger);
    await user.click(await screen.findByRole('option', { name: /checkout-api/i }));

    expect(submitButton).toBeEnabled();
    await user.click(submitButton);

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        question: 'Which service is producing the most errors?',
        serviceName: 'checkout-api',
        organizationId: 'org-1',
      });
      expect(
        screen.getByText(/checkout-api shows a 4\.2% error rate from payment gateway timeouts\./i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/completed/i)).toBeInTheDocument();
    expect(screen.getByText(/1 service\(s\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /new investigation/i }));
    expect(screen.getByText(/what incident would you like to investigate\?/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start investigation/i })).toBeDisabled();
  });
});
