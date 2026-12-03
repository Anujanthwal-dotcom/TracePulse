import { Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components';
import {
  useCreateIncidentMutation,
  useUpdateIncidentMutation,
} from '@/features/overview/hooks/use-overview';
import type { AlertSeverity, Incident } from '@/lib/api/types';
import { INCIDENT_STATUS_LABELS, SEVERITY_BADGE_MAP } from '@/lib/constants';

const SEVERITIES: AlertSeverity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const createIncidentSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(240),
  summary: z.string().trim().max(4000).optional(),
});

export interface CreateIncidentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceNames: string[];
}

export function CreateIncidentDialog({
  open,
  onOpenChange,
  serviceNames,
}: CreateIncidentDialogProps) {
  const createIncidentMutation = useCreateIncidentMutation();

  const [title, setTitle] = useState('');
  const [serviceName, setServiceName] = useState('none');
  const [severity, setSeverity] = useState<AlertSeverity>('HIGH');
  const [summary, setSummary] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const resetForm = () => {
    setTitle('');
    setServiceName('none');
    setSeverity('HIGH');
    setSummary('');
    setFieldError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldError(null);

    const parsed = createIncidentSchema.safeParse({ title, summary });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Please check the incident details.');
      return;
    }

    await createIncidentMutation.mutateAsync({
      title: parsed.data.title,
      serviceName: serviceName === 'none' ? undefined : serviceName,
      severity,
      summary: parsed.data.summary || undefined,
    });

    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Report Incident</DialogTitle>
          <DialogDescription>
            Open an incident record to coordinate investigation and track timeline events.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="incident-title" className="text-xs font-semibold text-ink">
              Title
            </label>
            <Input
              id="incident-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Checkout latency degradation"
              disabled={createIncidentMutation.isPending}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="incident-service" className="text-xs font-semibold text-ink">
                Affected Service
              </label>
              <Select
                value={serviceName}
                onValueChange={setServiceName}
                disabled={createIncidentMutation.isPending}
              >
                <SelectTrigger id="incident-service">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unspecified</SelectItem>
                  {serviceNames.map((svc) => (
                    <SelectItem key={svc} value={svc}>
                      {svc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="incident-severity" className="text-xs font-semibold text-ink">
                Severity
              </label>
              <Select
                value={severity}
                onValueChange={(val) => setSeverity(val as AlertSeverity)}
                disabled={createIncidentMutation.isPending}
              >
                <SelectTrigger id="incident-severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((sev) => (
                    <SelectItem key={sev} value={sev}>
                      {sev}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="incident-summary" className="text-xs font-semibold text-ink">
              Summary
            </label>
            <textarea
              id="incident-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Observed symptoms, affected endpoints, or customer impact..."
              disabled={createIncidentMutation.isPending}
              className="w-full rounded-[var(--mp-radius-sm)] border border-border bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
            />
          </div>

          {fieldError && (
            <p role="alert" className="text-xs font-medium text-brand-red">
              {fieldError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={createIncidentMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={createIncidentMutation.isPending}>
              {createIncidentMutation.isPending ? 'Opening...' : 'Report Incident'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface IncidentDetailDialogProps {
  incident: Incident | null;
  onOpenChange: (open: boolean) => void;
}

export function IncidentDetailDialog({ incident, onOpenChange }: IncidentDetailDialogProps) {
  const updateIncidentMutation = useUpdateIncidentMutation();
  const [rootCauseNotes, setRootCauseNotes] = useState('');

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setRootCauseNotes('');
    }
    onOpenChange(open);
  };

  const handleStatusUpdate = async (
    nextStatus: 'ACKNOWLEDGED' | 'INVESTIGATING' | 'RESOLVED',
  ) => {
    if (!incident) {
      return;
    }
    await updateIncidentMutation.mutateAsync({
      incidentId: incident.id,
      payload: {
        status: nextStatus,
        rootCauseSummary:
          nextStatus === 'RESOLVED' && rootCauseNotes.trim()
            ? rootCauseNotes.trim()
            : undefined,
      },
    });
    handleOpenChange(false);
  };

  return (
    <Dialog open={Boolean(incident)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {incident && (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-6">
                <Badge variant={SEVERITY_BADGE_MAP[incident.severity] ?? 'neutral'}>
                  {incident.severity}
                </Badge>
                <Badge variant={incident.status === 'RESOLVED' ? 'green' : 'orange'}>
                  {INCIDENT_STATUS_LABELS[incident.status] ?? incident.status}
                </Badge>
                {incident.serviceName && (
                  <span className="font-mono text-xs text-ink-muted">{incident.serviceName}</span>
                )}
              </div>
              <DialogTitle className="pt-1">{incident.title}</DialogTitle>
              <DialogDescription>
                Opened {new Date(incident.startedAt).toLocaleString()}
                {incident.resolvedAt
                  ? ` · Resolved ${new Date(incident.resolvedAt).toLocaleString()}`
                  : ''}
              </DialogDescription>
            </DialogHeader>

            {incident.summary && (
              <p className="rounded-[var(--mp-radius-sm)] border border-border-subtle bg-subtle/40 px-3 py-2.5 text-xs text-ink-secondary leading-relaxed">
                {incident.summary}
              </p>
            )}

            {incident.rootCauseSummary && (
              <div className="rounded-[var(--mp-radius-sm)] border border-brand-green-border bg-mint/60 px-3 py-2.5 text-xs text-ink">
                <div className="font-semibold mb-0.5">Root Cause Summary</div>
                <p className="text-ink-secondary leading-relaxed">{incident.rootCauseSummary}</p>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs font-semibold text-ink">Timeline Events</div>
              {incident.events.length === 0 ? (
                <p className="text-xs text-ink-muted">No timeline events recorded.</p>
              ) : (
                <div className="max-h-44 divide-y divide-border-subtle overflow-y-auto rounded-[var(--mp-radius-sm)] border border-border">
                  {incident.events.map((evt) => (
                    <div key={evt.id} className="px-3 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-ink">
                          {evt.eventType}
                        </span>
                        <span className="font-mono text-[11px] text-ink-muted">
                          {new Date(evt.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-0.5 text-ink-secondary">{evt.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {incident.status !== 'RESOLVED' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="incident-root-cause"
                  className="text-xs font-semibold text-ink"
                >
                  Resolution / Root Cause Notes (optional)
                </label>
                <Input
                  id="incident-root-cause"
                  value={rootCauseNotes}
                  onChange={(e) => setRootCauseNotes(e.target.value)}
                  placeholder="Describe what fixed the issue..."
                  disabled={updateIncidentMutation.isPending}
                />
              </div>
            )}

            <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
              <div>
                {incident.serviceName && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      to={`/ai-investigation?service=${encodeURIComponent(incident.serviceName)}`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Investigate with AI
                    </Link>
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {incident.status === 'OPEN' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updateIncidentMutation.isPending}
                    onClick={() => void handleStatusUpdate('ACKNOWLEDGED')}
                  >
                    Acknowledge
                  </Button>
                )}
                {(incident.status === 'OPEN' || incident.status === 'ACKNOWLEDGED') && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updateIncidentMutation.isPending}
                    onClick={() => void handleStatusUpdate('INVESTIGATING')}
                  >
                    Investigating
                  </Button>
                )}
                {incident.status !== 'RESOLVED' && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={updateIncidentMutation.isPending}
                    onClick={() => void handleStatusUpdate('RESOLVED')}
                  >
                    Resolve Incident
                  </Button>
                )}
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
