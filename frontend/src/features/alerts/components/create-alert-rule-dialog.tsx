import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import {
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
import { useCreateAlertRuleMutation } from '@/features/overview/hooks/use-overview';
import type { AlertSeverity, ApplicationSummary } from '@/lib/api/types';

const METRIC_PRESETS = [
  { value: 'error_rate', label: 'Error Rate (%)' },
  { value: 'p95_latency_ms', label: 'p95 Latency (ms)' },
  { value: 'p99_latency_ms', label: 'p99 Latency (ms)' },
  { value: 'request_rate', label: 'Request Count' },
  { value: 'http.server.request.duration', label: 'http.server.request.duration' },
  { value: '__custom__', label: 'Custom metric name...' },
] as const;

const OPERATORS = [
  { value: 'gt', label: '>' },
  { value: 'gte', label: '>=' },
  { value: 'lt', label: '<' },
  { value: 'lte', label: '<=' },
  { value: 'eq', label: '=' },
] as const;

const SEVERITIES: AlertSeverity[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const alertRuleSchema = z.object({
  name: z.string().trim().min(2, 'Rule name must be at least 2 characters').max(160),
  metricName: z.string().trim().min(1, 'Metric name is required').max(160),
  threshold: z.number().finite('Enter a valid numeric threshold'),
  windowMinutes: z.number().int().min(1).max(1440),
});

export interface CreateAlertRuleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applications: ApplicationSummary[];
}

export function CreateAlertRuleDialog({
  open,
  onOpenChange,
  applications,
}: CreateAlertRuleDialogProps) {
  const createRuleMutation = useCreateAlertRuleMutation();

  const [name, setName] = useState('');
  const [applicationId, setApplicationId] = useState('all');
  const [metricPreset, setMetricPreset] = useState('error_rate');
  const [customMetric, setCustomMetric] = useState('');
  const [operator, setOperator] = useState('gte');
  const [threshold, setThreshold] = useState('5');
  const [windowMinutes, setWindowMinutes] = useState('5');
  const [severity, setSeverity] = useState<AlertSeverity>('HIGH');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const resetForm = () => {
    setName('');
    setApplicationId('all');
    setMetricPreset('error_rate');
    setCustomMetric('');
    setOperator('gte');
    setThreshold('5');
    setWindowMinutes('5');
    setSeverity('HIGH');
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

    const resolvedMetric = metricPreset === '__custom__' ? customMetric : metricPreset;
    const parsed = alertRuleSchema.safeParse({
      name,
      metricName: resolvedMetric,
      threshold: Number(threshold),
      windowMinutes: Number(windowMinutes),
    });

    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Please check the alert rule inputs.');
      return;
    }

    await createRuleMutation.mutateAsync({
      applicationId: applicationId === 'all' ? undefined : applicationId,
      name: parsed.data.name,
      metricName: parsed.data.metricName,
      conditionOperator: operator,
      threshold: parsed.data.threshold,
      windowMinutes: parsed.data.windowMinutes,
      severity,
      isEnabled: true,
    });

    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Alert Rule</DialogTitle>
          <DialogDescription>
            Automatically open an incident when a service health metric or custom metric breaches a
            threshold.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="alert-rule-name" className="text-xs font-semibold text-ink">
              Rule Name
            </label>
            <Input
              id="alert-rule-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. High Checkout Error Rate"
              disabled={createRuleMutation.isPending}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="alert-target-app" className="text-xs font-semibold text-ink">
                Target Service
              </label>
              <Select
                value={applicationId}
                onValueChange={setApplicationId}
                disabled={createRuleMutation.isPending}
              >
                <SelectTrigger id="alert-target-app">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All services</SelectItem>
                  {applications.map((app) => (
                    <SelectItem key={app.id} value={app.id}>
                      {app.name} ({app.serviceName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="alert-severity" className="text-xs font-semibold text-ink">
                Severity
              </label>
              <Select
                value={severity}
                onValueChange={(val) => setSeverity(val as AlertSeverity)}
                disabled={createRuleMutation.isPending}
              >
                <SelectTrigger id="alert-severity">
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
            <label htmlFor="alert-metric" className="text-xs font-semibold text-ink">
              Metric
            </label>
            <Select
              value={metricPreset}
              onValueChange={setMetricPreset}
              disabled={createRuleMutation.isPending}
            >
              <SelectTrigger id="alert-metric">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METRIC_PRESETS.map((preset) => (
                  <SelectItem key={preset.value} value={preset.value}>
                    {preset.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {metricPreset === '__custom__' && (
              <Input
                value={customMetric}
                onChange={(e) => setCustomMetric(e.target.value)}
                placeholder="Custom OpenTelemetry metric name"
                className="mt-2 font-mono text-xs"
                disabled={createRuleMutation.isPending}
              />
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="alert-operator" className="text-xs font-semibold text-ink">
                Operator
              </label>
              <Select
                value={operator}
                onValueChange={setOperator}
                disabled={createRuleMutation.isPending}
              >
                <SelectTrigger id="alert-operator">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OPERATORS.map((op) => (
                    <SelectItem key={op.value} value={op.value}>
                      {op.label} ({op.value})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="alert-threshold" className="text-xs font-semibold text-ink">
                Threshold
              </label>
              <Input
                id="alert-threshold"
                type="number"
                step="any"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                disabled={createRuleMutation.isPending}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="alert-window" className="text-xs font-semibold text-ink">
                Window (m)
              </label>
              <Input
                id="alert-window"
                type="number"
                min={1}
                max={1440}
                value={windowMinutes}
                onChange={(e) => setWindowMinutes(e.target.value)}
                disabled={createRuleMutation.isPending}
              />
            </div>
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
              disabled={createRuleMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={createRuleMutation.isPending}>
              {createRuleMutation.isPending ? 'Creating...' : 'Create Alert Rule'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
