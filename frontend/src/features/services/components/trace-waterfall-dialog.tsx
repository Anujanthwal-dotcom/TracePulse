import { GitBranch } from 'lucide-react';
import { useMemo } from 'react';
import {
  Badge,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  ErrorState,
  Skeleton,
} from '@/components';
import { useTraceSpans } from '@/features/overview/hooks/use-overview';
import { normalizeApiError } from '@/lib/api/error-handler';
import type { TraceSpan } from '@/lib/api/types';
import { cn } from '@/lib/utils';

interface SpanRow {
  span: TraceSpan;
  depth: number;
  offsetPct: number;
  widthPct: number;
}

function buildWaterfallRows(spans: TraceSpan[]): { rows: SpanRow[]; totalMs: number } {
  if (spans.length === 0) {
    return { rows: [], totalMs: 0 };
  }

  const byId = new Map(spans.map((s) => [s.spanId, s]));
  const depthMemo = new Map<string, number>();

  const getDepth = (spanId: string, seen = new Set<string>()): number => {
    const cached = depthMemo.get(spanId);
    if (cached !== undefined) {
      return cached;
    }
    if (seen.has(spanId)) {
      return 0;
    }
    const span = byId.get(spanId);
    if (!span || !span.parentSpanId || !byId.has(span.parentSpanId)) {
      depthMemo.set(spanId, 0);
      return 0;
    }
    seen.add(spanId);
    const depth = Math.min(6, getDepth(span.parentSpanId, seen) + 1);
    depthMemo.set(spanId, depth);
    return depth;
  };

  const startTimes = spans.map((s) => new Date(s.startTime).getTime());
  const endTimes = spans.map((s) => {
    const parsedEnd = new Date(s.endTime).getTime();
    const startMs = new Date(s.startTime).getTime();
    return Number.isFinite(parsedEnd) && parsedEnd >= startMs
      ? parsedEnd
      : startMs + s.durationMs;
  });
  const minStart = Math.min(...startTimes);
  const maxEnd = Math.max(...endTimes);
  const totalMs = Math.max(0.1, maxEnd - minStart);

  const ordered = [...spans].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
  );

  const rows = ordered.map((span) => {
    const spanStart = new Date(span.startTime).getTime();
    const offsetPct = Math.max(0, Math.min(98, ((spanStart - minStart) / totalMs) * 100));
    const rawWidth = (Math.max(span.durationMs, 0.2) / totalMs) * 100;
    const widthPct = Math.max(2, Math.min(100 - offsetPct, rawWidth));
    return {
      span,
      depth: getDepth(span.spanId),
      offsetPct,
      widthPct,
    };
  });

  return { rows, totalMs };
}

export interface TraceWaterfallDialogProps {
  traceId: string | null;
  onOpenChange: (open: boolean) => void;
}

export function TraceWaterfallDialog({ traceId, onOpenChange }: TraceWaterfallDialogProps) {
  const spansQuery = useTraceSpans(traceId);
  const { rows, totalMs } = useMemo(
    () => buildWaterfallRows(spansQuery.data ?? []),
    [spansQuery.data],
  );

  return (
    <Dialog open={Boolean(traceId)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-ink-muted" />
            Trace Waterfall
          </DialogTitle>
          <DialogDescription className="font-mono text-xs break-all">
            {traceId ?? ''}
            {rows.length > 0 ? ` · ${rows.length} span(s) · ${totalMs.toFixed(1)} ms total` : ''}
          </DialogDescription>
        </DialogHeader>

        {spansQuery.isLoading ? (
          <div className="space-y-2 py-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : spansQuery.isError ? (
          <ErrorState
            title="Unable to load trace spans"
            message={normalizeApiError(spansQuery.error).message}
            onRetry={() => void spansQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">No spans found for this trace.</p>
        ) : (
          <div className="max-h-[60vh] divide-y divide-border-subtle overflow-y-auto rounded-[var(--mp-radius-md)] border border-border">
            {rows.map(({ span, depth, offsetPct, widthPct }) => {
              const isError = span.statusCode === 'ERROR';
              return (
                <div
                  key={span.id}
                  className="grid grid-cols-1 gap-2 px-3.5 py-2.5 sm:grid-cols-12 sm:items-center"
                >
                  <div
                    className="min-w-0 sm:col-span-6"
                    style={{ paddingLeft: `${depth * 14}px` }}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate font-mono text-xs font-semibold text-ink">
                        {span.operationName}
                      </span>
                      <Badge variant={isError ? 'red' : 'green'} className="shrink-0">
                        {span.statusCode}
                      </Badge>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-muted">
                      <span>{span.serviceName}</span>
                      <span className="font-mono">{span.kind}</span>
                    </div>
                  </div>

                  <div className="sm:col-span-4">
                    <div className="relative h-4 w-full rounded bg-subtle/80 overflow-hidden">
                      <div
                        className={cn(
                          'absolute top-0.5 bottom-0.5 rounded-xs',
                          isError ? 'bg-brand-red' : 'bg-brand-blue',
                        )}
                        style={{
                          left: `${offsetPct}%`,
                          width: `${widthPct}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="text-right font-mono text-xs tabular-nums text-ink sm:col-span-2">
                    {span.durationMs.toFixed(1)} ms
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
