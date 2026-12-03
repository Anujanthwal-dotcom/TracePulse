import { KeyRound, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components';
import {
  useApplicationsList,
  useProjectsList,
} from '@/features/overview/hooks/use-overview';
import type { ApplicationSummary } from '@/lib/api/types';
import { ApplicationApiKeysDialog } from '../components/application-api-keys-dialog';
import { RegisterApplicationDialog } from '../components/register-application-dialog';

const EMPTY_PROJECTS: never[] = [];

export function ApplicationsPage() {
  const appsQuery = useApplicationsList();
  const projectsQuery = useProjectsList();
  const apps = appsQuery.data ?? [];
  const projects = projectsQuery.data ?? EMPTY_PROJECTS;

  const [registerOpen, setRegisterOpen] = useState(false);
  const [selectedAppForKeys, setSelectedAppForKeys] = useState<ApplicationSummary | null>(null);

  const projectNamesById = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader className="flex-wrap items-center">
          <div>
            <CardTitle>Registered Applications</CardTitle>
            <CardDescription>Services configured in your active organization workspace.</CardDescription>
          </div>
          {apps.length > 0 && (
            <Button variant="primary" size="sm" onClick={() => setRegisterOpen(true)}>
              <Plus className="h-4 w-4" />
              Register Service
            </Button>
          )}
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {appsQuery.isLoading ? (
            <div className="p-5">
              <Skeleton className="h-32 w-full" />
            </div>
          ) : apps.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No applications registered"
                description="Create a project and register a service to organize telemetry and issue OpenTelemetry ingestion API keys."
                action={
                  <Button variant="primary" size="sm" onClick={() => setRegisterOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Register Service
                  </Button>
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Application</TableHead>
                  <TableHead>Service Name</TableHead>
                  <TableHead>Environment</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead className="text-right">Ingestion Keys</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apps.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell>
                      <div className="font-semibold text-ink">{app.name}</div>
                      {projectNamesById.has(app.projectId) && (
                        <div className="text-xs text-ink-muted">
                          {projectNamesById.get(app.projectId)}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-ink-secondary">
                      {app.serviceName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="mint">{app.environment}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-ink-muted">{app.language ?? '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setSelectedAppForKeys(app)}
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        API Keys
                      </Button>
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
