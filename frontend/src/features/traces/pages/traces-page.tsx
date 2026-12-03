import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components';
import { useTracesList } from '@/features/overview/hooks/use-overview';

export function TracesPage() {
  const tracesQuery = useTracesList();
  const traces = tracesQuery.data?.data ?? [];

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Recent Traces</CardTitle>
            <CardDescription>Aggregated OpenTelemetry root traces.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {tracesQuery.isLoading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : traces.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No traces captured yet"
                description="Send distributed OpenTelemetry spans from your registered applications to inspect service latency breakdowns."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Trace ID</TableHead>
                  <TableHead>Root Service</TableHead>
                  <TableHead>Operation</TableHead>
                  <TableHead className="text-right">Spans</TableHead>
                  <TableHead className="text-right">Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {traces.map((trace) => (
                  <TableRow key={trace.traceId}>
                    <TableCell className="font-mono text-xs text-ink">{trace.traceId}</TableCell>
                    <TableCell className="text-xs font-medium text-ink">
                      {trace.rootService}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-ink-secondary">
                      {trace.rootOperation}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant={trace.errorCount > 0 ? 'red' : 'green'}>
                        {trace.spanCount} ({trace.errorCount} err)
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {trace.durationMs.toFixed(1)} ms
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
