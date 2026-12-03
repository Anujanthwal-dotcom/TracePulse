import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components';
import {
  useAlertsList,
  useApplicationsList,
  useDeleteAlertRuleMutation,
  useUpdateAlertRuleMutation,
} from '@/features/overview/hooks/use-overview';
import type { AlertRule } from '@/lib/api/types';
import { SEVERITY_BADGE_MAP } from '@/lib/constants';
import { CreateAlertRuleDialog } from '../components/create-alert-rule-dialog';

export function AlertsPage() {
  const alertsQuery = useAlertsList();
  const appsQuery = useApplicationsList();
  const updateRuleMutation = useUpdateAlertRuleMutation();
  const deleteRuleMutation = useDeleteAlertRuleMutation();

  const alerts = alertsQuery.data ?? [];
  const applications = appsQuery.data ?? [];

  const [createOpen, setCreateOpen] = useState(false);
  const [ruleToDelete, setRuleToDelete] = useState<AlertRule | null>(null);

  const handleConfirmDelete = async () => {
    if (!ruleToDelete) {
      return;
    }
    await deleteRuleMutation.mutateAsync(ruleToDelete.id);
    setRuleToDelete(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Alert Rule
        </Button>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Configured Rules</CardTitle>
            <CardDescription>
              Threshold rules evaluated automatically when new telemetry batches arrive.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {alertsQuery.isLoading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : alerts.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No alert rules configured"
                description="Create a threshold rule to monitor service error rates, latency percentiles, or custom metrics."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Rule Name</TableHead>
                  <TableHead>Metric</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Enabled</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alerts.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell className="font-semibold text-ink">{rule.name}</TableCell>
                    <TableCell className="font-mono text-xs text-ink-secondary">
                      {rule.metricName}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {rule.conditionOperator} {rule.threshold} ({rule.windowMinutes}m)
                    </TableCell>
                    <TableCell>
                      <Badge variant={SEVERITY_BADGE_MAP[rule.severity] ?? 'neutral'}>
                        {rule.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={rule.isEnabled}
                        aria-label={`Toggle ${rule.name}`}
                        disabled={updateRuleMutation.isPending}
                        onCheckedChange={(checked) =>
                          void updateRuleMutation.mutate({
                            ruleId: rule.id,
                            payload: { isEnabled: checked },
                          })
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        aria-label={`Delete ${rule.name}`}
                        className="text-brand-red hover:bg-brand-red/10 hover:text-brand-red"
                        onClick={() => setRuleToDelete(rule)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CreateAlertRuleDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        applications={applications}
      />

      <ConfirmDialog
        open={Boolean(ruleToDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setRuleToDelete(null);
          }
        }}
        title="Delete alert rule?"
        description={
          ruleToDelete
            ? `Alert rule "${ruleToDelete.name}" will be permanently removed.`
            : ''
        }
        confirmLabel="Delete rule"
        destructive
        isLoading={deleteRuleMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
