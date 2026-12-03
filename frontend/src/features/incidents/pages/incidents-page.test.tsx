import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AlertsPage } from '@/features/alerts/pages/alerts-page';
import { IncidentsPage } from '@/features/incidents/pages/incidents-page';
import { observabilityApi } from '@/features/overview/services/observability-api';
import { useAuthStore } from '@/stores/auth-store';

function renderWithProviders(ui: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('AlertsPage and IncidentsPage workflows', () => {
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
    vi.spyOn(observabilityApi, 'listApplications').mockResolvedValue([]);
    vi.spyOn(observabilityApi, 'listServices').mockResolvedValue([]);
  });

  it('creates an alert rule from AlertsPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(observabilityApi, 'listAlerts').mockResolvedValue([]);
    const createRuleSpy = vi.spyOn(observabilityApi, 'createAlertRule').mockResolvedValueOnce({
      id: 'rule-1',
      organizationId: 'org-1',
      applicationId: null,
      name: 'High Error Rate',
      description: null,
      metricName: 'error_rate',
      conditionOperator: 'gte',
      threshold: 5,
      windowMinutes: 5,
      severity: 'HIGH',
      isEnabled: true,
      createdAt: '2026-12-03T10:00:00Z',
      updatedAt: '2026-12-03T10:00:00Z',
    });

    renderWithProviders(<AlertsPage />);

    expect(await screen.findByText('No alert rules configured')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Create Alert Rule/i }));

    await user.type(screen.getByLabelText('Rule Name'), 'High Error Rate');
    const buttons = screen.getAllByRole('button', { name: /Create Alert Rule/i });
    await user.click(buttons[buttons.length - 1]);

    await waitFor(() => {
      expect(createRuleSpy).toHaveBeenCalledWith({
        applicationId: undefined,
        name: 'High Error Rate',
        metricName: 'error_rate',
        conditionOperator: 'gte',
        threshold: 5,
        windowMinutes: 5,
        severity: 'HIGH',
        isEnabled: true,
      });
    });
  });

  it('reports and resolves an incident from IncidentsPage', async () => {
    const user = userEvent.setup();
    vi.spyOn(observabilityApi, 'listIncidents').mockResolvedValue({
      data: [
        {
          id: 'inc-1',
          organizationId: 'org-1',
          alertRuleId: null,
          title: 'Payment gateway timeouts',
          summary: '502 errors spiking on checkout-api',
          serviceName: 'checkout-api',
          severity: 'HIGH',
          status: 'OPEN',
          rootCauseSummary: null,
          startedAt: '2026-12-03T10:00:00Z',
          resolvedAt: null,
          createdAt: '2026-12-03T10:00:00Z',
          updatedAt: '2026-12-03T10:00:00Z',
          events: [
            {
              id: 'evt-1',
              incidentId: 'inc-1',
              eventType: 'CREATED',
              message: 'Incident opened',
              createdAt: '2026-12-03T10:00:00Z',
            },
          ],
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });

    const updateSpy = vi.spyOn(observabilityApi, 'updateIncident').mockResolvedValueOnce({
      id: 'inc-1',
      organizationId: 'org-1',
      alertRuleId: null,
      title: 'Payment gateway timeouts',
      summary: '502 errors spiking on checkout-api',
      serviceName: 'checkout-api',
      severity: 'HIGH',
      status: 'RESOLVED',
      rootCauseSummary: 'Rolled back payment client pool config',
      startedAt: '2026-12-03T10:00:00Z',
      resolvedAt: '2026-12-03T10:05:00Z',
      createdAt: '2026-12-03T10:00:00Z',
      updatedAt: '2026-12-03T10:05:00Z',
      events: [],
    });

    renderWithProviders(<IncidentsPage />);

    await user.click(await screen.findByText('Payment gateway timeouts'));
    expect(await screen.findByText('Timeline Events')).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/Resolution \/ Root Cause Notes/i),
      'Rolled back payment client pool config',
    );
    await user.click(screen.getByRole('button', { name: /Resolve Incident/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('inc-1', {
        status: 'RESOLVED',
        rootCauseSummary: 'Rolled back payment client pool config',
      });
    });
  });
});
