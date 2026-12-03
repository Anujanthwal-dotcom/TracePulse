import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { observabilityApi } from '@/features/overview/services/observability-api';
import { useAuthStore } from '@/stores/auth-store';
import { ApplicationsPage } from './applications-page';

function renderApplicationsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ApplicationsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('ApplicationsPage', () => {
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

  it('hides endpoint details in empty state and registers a new project + service + API key', async () => {
    const user = userEvent.setup();
    vi.spyOn(observabilityApi, 'listApplications').mockResolvedValue([]);
    vi.spyOn(observabilityApi, 'listProjects').mockResolvedValue([]);
    vi.spyOn(observabilityApi, 'listApiKeys').mockResolvedValue([]);

    const createProjectSpy = vi.spyOn(observabilityApi, 'createProject').mockResolvedValueOnce({
      id: 'proj-1',
      organizationId: 'org-1',
      name: 'Core Platform',
      slug: 'core-platform',
      description: null,
      createdAt: '2026-12-03T10:00:00Z',
      updatedAt: '2026-12-03T10:00:00Z',
    });

    const createAppSpy = vi
      .spyOn(observabilityApi, 'createApplication')
      .mockResolvedValueOnce({
        id: 'app-1',
        organizationId: 'org-1',
        projectId: 'proj-1',
        name: 'Checkout API',
        slug: 'checkout-api',
        environment: 'production',
        serviceName: 'checkout-api',
        language: null,
        metadataJson: null,
        createdAt: '2026-12-03T10:00:00Z',
        updatedAt: '2026-12-03T10:00:00Z',
      });

    const createKeySpy = vi.spyOn(observabilityApi, 'createApiKey').mockResolvedValueOnce({
      id: 'key-1',
      organizationId: 'org-1',
      applicationId: 'app-1',
      name: 'prod-collector',
      keyPrefix: 'tp_live_',
      isActive: true,
      lastUsedAt: null,
      revokedAt: null,
      createdAt: '2026-12-03T10:00:00Z',
      rawKey: 'tp_live_secret_12345',
    });

    renderApplicationsPage();

    expect(await screen.findByText('No applications registered')).toBeInTheDocument();
    expect(screen.queryByText(/\/api\/v1/i)).not.toBeInTheDocument();

    const registerButtons = screen.getAllByRole('button', { name: /Register Service/i });
    expect(registerButtons).toHaveLength(1);
    await user.click(registerButtons[0]);

    await user.type(screen.getByLabelText('Project'), 'Core Platform');
    await user.type(screen.getByLabelText('Application Name'), 'Checkout API');

    expect(screen.getByLabelText('Service Name')).toHaveValue('checkout-api');

    const submitButtons = screen.getAllByRole('button', { name: /Register Service/i });
    await user.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(createProjectSpy).toHaveBeenCalledWith({ name: 'Core Platform' });
      expect(createAppSpy).toHaveBeenCalledWith({
        projectId: 'proj-1',
        name: 'Checkout API',
        serviceName: 'checkout-api',
        environment: 'production',
        language: undefined,
      });
    });

    expect(await screen.findByText('Ingestion API Keys')).toBeInTheDocument();

    await user.type(screen.getByLabelText('API key name'), 'prod-collector');
    await user.click(screen.getByRole('button', { name: /Issue Key/i }));

    await waitFor(() => {
      expect(createKeySpy).toHaveBeenCalledWith({
        applicationId: 'app-1',
        name: 'prod-collector',
      });
    });

    expect(await screen.findByText('tp_live_secret_12345')).toBeInTheDocument();
  });
});
