import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuestRoute, ProtectedRoute } from '@/app/router/protected-route';
import { PRIMARY_NAV_ITEMS } from '@/app/layouts/navigation';
import { useAuthStore } from '@/stores/auth-store';
import { authApi } from '../services/auth-api';
import { LoginPage } from './login-page';
import { RegisterPage } from './register-page';

function renderWithProviders(ui: React.ReactElement, initialEntries = ['/login']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Authentication pages & ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      status: 'unauthenticated',
      accessToken: null,
      user: null,
      activeOrganizationId: null,
    });
    vi.restoreAllMocks();
  });

  it('validates login inputs and stores session only in memory on success', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authApi, 'login').mockResolvedValueOnce({
      accessToken: 'access-123',
      refreshToken: 'refresh-123',
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: 'u1',
        email: 'alex@example.com',
        name: 'Alex',
        memberships: [{ organizationId: 'org-1', role: 'OWNER' }],
      },
    });

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/overview" element={<div>Overview Loaded</div>} />
      </Routes>,
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText(/valid work or personal email/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Overview Loaded')).toBeInTheDocument();
    });
    expect(loginSpy).toHaveBeenCalledWith({
      email: 'alex@example.com',
      password: 'StrongPass123!',
    });
    expect(useAuthStore.getState().accessToken).toBe('access-123');
    expect(localStorage.getItem('refreshToken')).toBeNull();
    expect(localStorage.getItem('accessToken')).toBeNull();
  });

  it('validates password confirmation on registration', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
      </Routes>,
      ['/register'],
    );

    await user.type(screen.getByLabelText(/full name/i), 'Alex Rivera');
    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: /create workspace/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users away from protected routes', () => {
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Gate</div>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Secret Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      ['/dashboard'],
    );

    expect(screen.getByText('Login Gate')).toBeInTheDocument();
    expect(screen.queryByText('Secret Dashboard')).not.toBeInTheDocument();
  });

  it('places Overview first in navigation and redirects authenticated guests to /overview', () => {
    expect(PRIMARY_NAV_ITEMS[0]?.path).toBe('/overview');
    expect(PRIMARY_NAV_ITEMS[0]?.label).toBe('Overview');

    useAuthStore.setState({
      status: 'authenticated',
      accessToken: 'access-123',
      user: {
        id: 'u1',
        email: 'alex@example.com',
        name: 'Alex',
        memberships: [{ organizationId: 'org-1', role: 'OWNER' }],
      },
      activeOrganizationId: 'org-1',
    });

    renderWithProviders(
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<div>Login Page</div>} />
        </Route>
        <Route path="/overview" element={<div>Overview Landing</div>} />
      </Routes>,
      ['/login'],
    );

    expect(screen.getByText('Overview Landing')).toBeInTheDocument();
  });
});
