import { ChevronRight, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components';
import { ApplicationApiKeysDialog } from '@/features/applications/components/application-api-keys-dialog';
import { RegisterApplicationDialog } from '@/features/applications/components/register-application-dialog';
import { normalizeApiError } from '@/lib/api/error-handler';
import type { ApplicationSummary, ProjectSummary, ServiceHealth } from '@/lib/api/types';
import {
  useApplicationsList,
  useProjectsList,
  useServicesList,
} from '../hooks/use-overview';

const EMPTY_PROJECTS: ProjectSummary[] = [];
const EMPTY_APPS: ApplicationSummary[] = [];
const EMPTY_SERVICES: ServiceHealth[] = [];

interface ServiceDirectoryRow {
  key: string;
  displayName: string;
  serviceName: string;
  environment: string;
  language: string | null;
  projectName?: string;
  status: string | null;
}

export function OverviewPage() {
  const navigate = useNavigate();
  const appsQuery = useApplicationsList();
  const servicesQuery = useServicesList();
  const projectsQuery = useProjectsList();

  const apps = appsQuery.data ?? EMPTY_APPS;
  const services = servicesQuery.data ?? EMPTY_SERVICES;
  const projects = projectsQuery.data ?? EMPTY_PROJECTS;

  const [registerOpen, setRegisterOpen] = useState(false);
  const [selectedAppForKeys, setSelectedAppForKeys] = useState<ApplicationSummary | null>(null);

  const serviceRows = useMemo<ServiceDirectoryRow[]>(() => {
    const projectNamesById = new Map(projects.map((project) => [project.id, project.name]));
    const healthByKey = new Map(
      services.map((svc) => [`${svc.serviceName}::${svc.environment}`, svc]),
    );
    const seen = new Set<string>();
    const rows: ServiceDirectoryRow[] = [];

    for (const app of apps) {
      const compositeKey = `${app.serviceName}::${app.environment}`;
      seen.add(compositeKey);
      const health = healthByKey.get(compositeKey);
      rows.push({
        key: app.id,
        displayName: app.name,
        serviceName: app.serviceName,
        environment: app.environment,
        language: app.language,
        projectName: projectNamesById.get(app.projectId),
        status: health?.status ?? null,
      });
    }

    for (const svc of services) {
      const compositeKey = `${svc.serviceName}::${svc.environment}`;
      if (seen.has(compositeKey)) {
        continue;
      }
      rows.push({
        key: `health-${compositeKey}`,
        displayName: svc.serviceName,
        serviceName: svc.serviceName,
        environment: svc.environment,
        language: null,
        status: svc.status,
      });
    }

    return rows;
  }, [apps, projects, services]);

  const isLoading = appsQuery.isLoading || servicesQuery.isLoading;
  const error = appsQuery.error ?? servicesQuery.error;

  const handleOpenService = (row: ServiceDirectoryRow) => {
    void navigate(
      `/overview/${encodeURIComponent(row.serviceName)}?environment=${encodeURIComponent(row.environment)}`,
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={() => setRegisterOpen(true)}>
          <Plus className="h-4 w-4" />
          Register New Service
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Services</CardTitle>
            <CardDescription>
              Select a service to inspect its latency, error rate, logs, traces, and metrics.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {isLoading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : error ? (
            <div className="p-5">
              <ErrorState
                title="Unable to load services"
                message={normalizeApiError(error).message}
                onRetry={() => {
                  void appsQuery.refetch();
                  void servicesQuery.refetch();
                }}
              />
            </div>
          ) : serviceRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No services registered yet"
                description="Register a service and issue an ingestion API key to collect logs, metrics, and traces."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Service</TableHead>
                  <TableHead>Service ID</TableHead>
                  <TableHead>Environment</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {serviceRows.map((row) => (
                  <TableRow
                    key={row.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenService(row)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpenService(row);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="font-semibold text-ink">{row.displayName}</div>
                      {row.projectName && (
                        <div className="text-xs text-ink-muted">{row.projectName}</div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-ink-secondary">
                      {row.serviceName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="mint">{row.environment}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-ink-muted">{row.language ?? '—'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          row.status === 'healthy'
                            ? 'green'
                            : row.status === 'degraded'
                              ? 'amber'
                              : 'neutral'
                        }
                        dot
                      >
                        {row.status ?? 'Awaiting telemetry'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-ink-muted">
                      <ChevronRight className="ml-auto h-4 w-4" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <RegisterApplicationDialog
        open={registerOpen}
        onOpenChange={setRegisterOpen}
        projects={projects}
        onRegistered={(created) => setSelectedAppForKeys(created)}
      />

      <ApplicationApiKeysDialog
        application={selectedAppForKeys}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAppForKeys(null);
          }
        }}
      />
    </div>
  );
}
