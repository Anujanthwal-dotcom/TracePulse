import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/layouts/app-shell';
import { Skeleton } from '@/components';
import { GuestRoute, ProtectedRoute } from './protected-route';

const LoginPage = lazy(() =>
  import('@/features/auth/pages/login-page').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/features/auth/pages/register-page').then((m) => ({ default: m.RegisterPage })),
);
const OverviewPage = lazy(() =>
  import('@/features/overview/pages/overview-page').then((m) => ({ default: m.OverviewPage })),
);
const ServiceDetailPage = lazy(() =>
  import('@/features/services/pages/service-detail-page').then((m) => ({
    default: m.ServiceDetailPage,
  })),
);
const AlertsPage = lazy(() =>
  import('@/features/alerts/pages/alerts-page').then((m) => ({ default: m.AlertsPage })),
);
const IncidentsPage = lazy(() =>
  import('@/features/incidents/pages/incidents-page').then((m) => ({ default: m.IncidentsPage })),
);
const AiInvestigationPage = lazy(() =>
  import('@/features/ai-investigation/pages/ai-investigation-page').then((m) => ({
    default: m.AiInvestigationPage,
  })),
);
const SettingsPage = lazy(() =>
  import('@/features/settings/pages/settings-page').then((m) => ({ default: m.SettingsPage })),
);
const DesignSystemPage = lazy(() =>
  import('@/pages/design-system-page').then((m) => ({ default: m.DesignSystemPage })),
);

function PageFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute>
              <AppShell>
                <Suspense fallback={<PageFallback />}>
                  <Routes>
                    <Route path="/overview" element={<OverviewPage />} />
                    <Route path="/overview/:serviceName" element={<ServiceDetailPage />} />
                    <Route path="/applications" element={<Navigate to="/overview" replace />} />
                    <Route path="/logs" element={<Navigate to="/overview" replace />} />
                    <Route path="/metrics" element={<Navigate to="/overview" replace />} />
                    <Route path="/traces" element={<Navigate to="/overview" replace />} />
                    <Route path="/services" element={<Navigate to="/overview" replace />} />
                    <Route path="/services/:serviceName" element={<ServiceDetailPage />} />
                    <Route path="/alerts" element={<AlertsPage />} />
                    <Route path="/incidents" element={<IncidentsPage />} />
                    <Route path="/ai-investigation" element={<AiInvestigationPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/design-system" element={<DesignSystemPage />} />
                    <Route path="/" element={<Navigate to="/overview" replace />} />
                    <Route path="*" element={<Navigate to="/overview" replace />} />
                  </Routes>
                </Suspense>
              </AppShell>
            </ProtectedRoute>
          }
          path="*"
        />
      </Routes>
    </Suspense>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
