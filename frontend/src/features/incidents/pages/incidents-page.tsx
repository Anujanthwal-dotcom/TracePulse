import { ChevronRight, Plus } from 'lucide-react';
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
  useIncidentsList,
  useServicesList,
} from '@/features/overview/hooks/use-overview';
import type { Incident } from '@/lib/api/types';
import { INCIDENT_STATUS_LABELS, SEVERITY_BADGE_MAP } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { CreateIncidentDialog, IncidentDetailDialog } from '../components/incident-dialogs';

const STATUS_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'ACKNOWLEDGED', label: 'Acknowledged' },
  { value: 'INVESTIGATING', label: 'Investigating' },
  { value: 'RESOLVED', label: 'Resolved' },
] as const;

export function IncidentsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);

  const incidentsQuery = useIncidentsList(statusFilter === 'ALL' ? undefined : statusFilter);
  const appsQuery = useApplicationsList();
  const servicesQuery = useServicesList();

  const incidents = incidentsQuery.data?.data ?? [];

  const serviceNames = useMemo(() => {
    const names = new Set<string>();
    for (const app of appsQuery.data ?? []) {
      names.add(app.serviceName);
    }
    for (const svc of servicesQuery.data ?? []) {
      names.add(svc.serviceName);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [appsQuery.data, servicesQuery.data]);

  const selectedIncident: Incident | null =
    incidents.find((item) => item.id === selectedIncidentId) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-[var(--mp-radius-sm)] border border-border bg-subtle p-1">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={cn(
                'rounded-[var(--mp-radius-xs)] px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                statusFilter === filter.value
                  ? 'bg-surface text-ink shadow-[var(--mp-shadow-xs)] border border-border'
                  : 'text-ink-secondary hover:text-ink',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Report Incident
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Incident Timeline</CardTitle>
            <CardDescription>
              Select an incident to review timeline events and update investigation status.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {incidentsQuery.isLoading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : incidents.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No incidents reported"
                description="Incidents triggered by alert rules or reported manually will appear here."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Title</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Started</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.map((inc) => (
                  <TableRow
                    key={inc.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedIncidentId(inc.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedIncidentId(inc.id);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <TableCell className="font-semibold text-ink">{inc.title}</TableCell>
                    <TableCell className="font-mono text-xs text-ink-secondary">
                      {inc.serviceName ?? '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={SEVERITY_BADGE_MAP[inc.severity] ?? 'neutral'}>
                        {inc.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={inc.status === 'RESOLVED' ? 'green' : 'orange'}>
                        {INCIDENT_STATUS_LABELS[inc.status] ?? inc.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-ink-muted">
                      {new Date(inc.startedAt).toLocaleString()}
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

      <CreateIncidentDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        serviceNames={serviceNames}
      />

      <IncidentDetailDialog
        incident={selectedIncident}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedIncidentId(null);
          }
        }}
      />
    </div>
  );
}
