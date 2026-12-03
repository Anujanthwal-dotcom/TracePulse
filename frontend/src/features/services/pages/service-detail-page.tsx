import {
  Activity,
  ArrowLeft,
  Cpu,
  FileText,
  Gauge,
  GitBranch,
  KeyRound,
  Layers,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  MetricCard,
  MetricCardSkeleton,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components';
import { ApplicationApiKeysDialog } from '@/features/applications/components/application-api-keys-dialog';
import {
  useApplicationsList,
  useLogsList,
  useMetricsList,
  useServicesList,
  useTracesList,
} from '@/features/overview/hooks/use-overview';
import { useDebounce } from '@/hooks';
import { normalizeApiError } from '@/lib/api/error-handler';
import type { ApplicationSummary } from '@/lib/api/types';
import { SEVERITY_BADGE_MAP } from '@/lib/constants';
import { TraceWaterfallDialog } from '../components/trace-waterfall-dialog';

const LOG_LEVELS = ['ALL', 'TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'] as const;

export function ServiceDetailPage() {
  const { serviceName = '' } = useParams<{ serviceName: string }>();
  const [searchParams] = useSearchParams();
  const environmentParam = searchParams.get('environment');
  const navigate = useNavigate();

  const decodedServiceName = decodeURIComponent(serviceName);
  const [selectedAppForKeys, setSelectedAppForKeys] = useState<ApplicationSummary | null>(null);
  const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);
  const [logSearch, setLogSearch] = useState('');
  const [logSeverity, setLogSeverity] = useState<string>('ALL');
  const debouncedLogSearch = useDebounce(logSearch, 250);

  const servicesQuery = useServicesList();
  const appsQuery = useApplicationsList();
  const logsQuery = useLogsList({
    serviceName: decodedServiceName,
    severity: logSeverity === 'ALL' ? undefined : logSeverity,
    search: debouncedLogSearch.trim() || undefined,
  });
  const tracesQuery = useTracesList({ serviceName: decodedServiceName });
  const metricsQuery = useMetricsList({ serviceName: decodedServiceName });

  const matchedHealth = (servicesQuery.data ?? []).find(
    (svc) =>
      svc.serviceName === decodedServiceName &&
      (!environmentParam || svc.environment === environmentParam),
  );
  const matchedApp = (appsQuery.data ?? []).find(
    (app) =>
      app.serviceName === decodedServiceName &&
      (!environmentParam || app.environment === environmentParam),
  );

  const logs = logsQuery.data?.data ?? [];
  const traces = tracesQuery.data?.data ?? [];
  const metrics = metricsQuery.data?.data ?? [];
  const logsTotal = logsQuery.data?.meta.total ?? logs.length;
  const tracesTotal = tracesQuery.data?.meta.total ?? traces.length;
  const metricsTotal = metricsQuery.data?.meta.total ?? metrics.length;

  const displayName = matchedApp?.name ?? decodedServiceName;
  const environment = matchedApp?.environment ?? matchedHealth?.environment ?? environmentParam;
  const status = matchedHealth?.status ?? null;
  const isKpiLoading = servicesQuery.isLoading || logsQuery.isLoading || tracesQuery.isLoading;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void navigate('/overview')}>
            <ArrowLeft className="h-4 w-4" />
            All Services
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-ink">{displayName}</h1>
            <span className="font-mono text-xs text-ink-muted">{decodedServiceName}</span>
            {environment && <Badge variant="mint">{environment}</Badge>}
            {matchedApp?.language && <Badge variant="neutral">{matchedApp.language}</Badge>}
            <Badge
              variant={
                status === 'healthy' ? 'green' : status === 'degraded' ? 'amber' : 'neutral'
              }
              dot
            >
              {status ?? 'Awaiting telemetry'}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link
              to={`/ai-investigation?service=${encodeURIComponent(decodedServiceName)}`}
            >
              <Sparkles className="h-4 w-4" />
              Investigate Service
            </Link>
          </Button>
          {matchedApp && (
            <Button variant="outline" size="sm" onClick={() => setSelectedAppForKeys(matchedApp)}>
              <KeyRound className="h-4 w-4" />
              API Keys
            </Button>
          )}
        </div>
      </div>

      {isKpiLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
          <MetricCardSkeleton />
        </div>
      ) : servicesQuery.isError ? (
        <ErrorState
          title="Unable to load service metrics"
          message={normalizeApiError(servicesQuery.error).message}
          onRetry={() => void servicesQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Throughput"
            value={`${matchedHealth?.requestRate ?? 0} req`}
            periodLabel="60m span window"
            accent="orange"
            icon={<Gauge className="h-4 w-4" />}
          />
          <MetricCard
            label="Error Rate"
            value={`${matchedHealth?.errorRate ?? 0}%`}
            periodLabel="60m span error ratio"
            accent="magenta"
            icon={<Activity className="h-4 w-4" />}
          />
          <MetricCard
            label="p95 Latency"
            value={`${matchedHealth?.p95LatencyMs ?? 0} ms`}
            periodLabel={`p50: ${matchedHealth?.p50LatencyMs ?? 0} ms · p99: ${matchedHealth?.p99LatencyMs ?? 0} ms`}
            accent="blue"
            icon={<Cpu className="h-4 w-4" />}
          />
          <MetricCard
            label="Captured Signals"
            value={String(tracesTotal + logsTotal + metricsTotal)}
            periodLabel={`${tracesTotal} traces · ${logsTotal} logs · ${metricsTotal} metrics`}
            accent="green"
            icon={<Layers className="h-4 w-4" />}
          />
        </div>
      )}

      <Card className="overflow-hidden">
        <Tabs defaultValue="logs">
          <CardHeader className="flex-wrap items-center">
            <div>
              <CardTitle>Service Telemetry</CardTitle>
              <CardDescription>
                Logs, distributed traces, and metrics filtered to {decodedServiceName}.
              </CardDescription>
            </div>
            <TabsList>
              <TabsTrigger value="logs">
                <FileText className="h-3.5 w-3.5" />
                Logs ({logsTotal})
              </TabsTrigger>
              <TabsTrigger value="traces">
                <GitBranch className="h-3.5 w-3.5" />
                Traces ({tracesTotal})
              </TabsTrigger>
              <TabsTrigger value="metrics">
                <Activity className="h-3.5 w-3.5" />
                Metrics ({metricsTotal})
              </TabsTrigger>
            </TabsList>
          </CardHeader>

          <CardContent className="px-0 pb-0">
            <TabsContent value="logs" className="mt-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-5 py-3 bg-subtle/25">
                <div className="w-full sm:w-72">
                  <SearchInput
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    onClear={() => setLogSearch('')}
                    placeholder="Filter log message..."
                  />
                </div>
                <div className="w-full sm:w-40">
                  <Select value={logSeverity} onValueChange={setLogSeverity}>
                    <SelectTrigger aria-label="Filter log level" className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LOG_LEVELS.map((lvl) => (
                        <SelectItem key={lvl} value={lvl}>
                          {lvl === 'ALL' ? 'All levels' : lvl}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {logsQuery.isLoading ? (
                <div className="p-5">
                  <Skeleton className="h-40 w-full" />
                </div>
              ) : logs.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    illustration="signal"
                    title="No matching logs"
                    description={`Logs emitted by ${decodedServiceName} will appear here once ingested and processed.`}
                  />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Level</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead>Trace ID</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-xs text-ink-muted whitespace-nowrap">
                          {new Date(log.timestamp).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={SEVERITY_BADGE_MAP[log.severity] ?? 'neutral'}>
                            {log.severity}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-ink-secondary max-w-md truncate">
                          {log.body}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-ink-muted">
                          {log.traceId ? (
                            <button
                              type="button"
                              onClick={() => setSelectedTraceId(log.traceId)}
                              className="text-brand-blue hover:underline cursor-pointer"
                            >
                              {log.traceId}
                            </button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </TabsContent>

            <TabsContent value="traces" className="mt-0">
              {tracesQuery.isLoading ? (
                <div className="p-5">
                  <Skeleton className="h-40 w-full" />
                </div>
              ) : traces.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    illustration="signal"
                    title="No traces captured for this service"
                    description={`Distributed spans emitted by ${decodedServiceName} will appear here once ingested.`}
                  />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Trace ID</TableHead>
                      <TableHead>Operation</TableHead>
                      <TableHead className="text-right">Spans</TableHead>
                      <TableHead className="text-right">Duration</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {traces.map((trace) => (
                      <TableRow
                        key={trace.traceId}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedTraceId(trace.traceId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTraceId(trace.traceId);
                          }
                        }}
                        className="cursor-pointer"
                      >
                        <TableCell className="font-mono text-xs text-brand-blue">
                          {trace.traceId}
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
            </TabsContent>

            <TabsContent value="metrics" className="mt-0">
              {metricsQuery.isLoading ? (
                <div className="p-5">
                  <Skeleton className="h-40 w-full" />
                </div>
              ) : metrics.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    illustration="signal"
                    title="No metrics captured for this service"
                    description={`Metric samples emitted by ${decodedServiceName} will appear here once ingested.`}
                  />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Metric</TableHead>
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
            </TabsContent>
          </CardContent>
        </Tabs>
      </Card>

      <ApplicationApiKeysDialog
        application={selectedAppForKeys}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAppForKeys(null);
          }
        }}
      />

      <TraceWaterfallDialog
        traceId={selectedTraceId}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTraceId(null);
          }
        }}
      />
    </div>
  );
}
