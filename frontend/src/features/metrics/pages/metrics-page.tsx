import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components';
import { useMetricsList } from '@/features/overview/hooks/use-overview';

export function MetricsPage() {
  const metricsQuery = useMetricsList();
  const metrics = metricsQuery.data?.data ?? [];

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Metric Samples</CardTitle>
            <CardDescription>Recent OpenTelemetry metric measurements.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {metricsQuery.isLoading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : metrics.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No metric samples recorded"
                description="Emit request rate, latency, CPU/memory, or custom OpenTelemetry metrics from your registered applications."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Metric</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                  <TableHead className="text-right">Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.map((sample) => (
                  <TableRow key={sample.id}>
                    <TableCell className="font-mono text-xs font-semibold text-ink">
                      {sample.name}
                    </TableCell>
                    <TableCell className="text-xs text-ink-secondary">{sample.serviceName}</TableCell>
                    <TableCell>
                      <Badge variant="neutral">{sample.metricType}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {sample.value} {sample.unit ?? ''}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-ink-muted">
                      {new Date(sample.timestamp).toLocaleTimeString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
