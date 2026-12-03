import { useNavigate } from 'react-router-dom';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components';
import { useServicesList } from '@/features/overview/hooks/use-overview';

export function ServicesPage() {
  const navigate = useNavigate();
  const servicesQuery = useServicesList();
  const services = servicesQuery.data ?? [];

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader>
          <div>
            <CardTitle>Service Health Catalog</CardTitle>
            <CardDescription>Computed continuously by the Python Polars aggregation worker.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {servicesQuery.isLoading ? (
            <div className="p-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : services.length === 0 ? (
            <div className="p-6">
              <EmptyState
                illustration="signal"
                title="No service snapshots available"
                description="Service health snapshots appear automatically after telemetry batches are processed."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Throughput</TableHead>
                  <TableHead className="text-right">Error Rate</TableHead>
                  <TableHead className="text-right">p50 / p95 / p99</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {services.map((svc) => (
                  <TableRow
                    key={`${svc.serviceName}-${svc.environment}`}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      void navigate(
                        `/services/${encodeURIComponent(svc.serviceName)}?environment=${encodeURIComponent(svc.environment)}`,
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        void navigate(
                          `/services/${encodeURIComponent(svc.serviceName)}?environment=${encodeURIComponent(svc.environment)}`,
                        );
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="font-semibold text-ink">{svc.serviceName}</div>
                      <div className="font-mono text-xs text-ink-muted">{svc.environment}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={svc.status === 'healthy' ? 'green' : 'amber'} dot>
                        {svc.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{svc.requestRate} req</TableCell>
                    <TableCell className="text-right tabular-nums">{svc.errorRate}%</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {svc.p50LatencyMs} / {svc.p95LatencyMs} / {svc.p99LatencyMs} ms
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
