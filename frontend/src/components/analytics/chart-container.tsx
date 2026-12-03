import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartSkeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { EmptyState } from './empty-state';

export interface ChartLegendItem {
  label: string;
  color: string;
}

export interface ChartContainerProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  legend?: ChartLegendItem[];
  footer?: ReactNode;
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  heightClass?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Standardized analytics chart wrapper enforcing consistent headers, grids, and legends.
 */
export function ChartContainer({
  title,
  description,
  actions,
  legend,
  footer,
  isLoading = false,
  isEmpty = false,
  emptyTitle = 'No chart signal yet',
  emptyDescription = 'Adjust your active filters or time window to inspect trend series.',
  heightClass = 'h-68',
  className,
  children,
}: ChartContainerProps) {
  if (isLoading) {
    return <ChartSkeleton heightClass={heightClass} />;
  }

  return (
    <Card className={cn('flex flex-col', className)}>
      <CardHeader className="flex-wrap gap-y-2 pb-2">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </CardHeader>

      {legend && legend.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 pb-3">
          {legend.map((item) => (
            <div
              key={item.label}
              className="inline-flex items-center gap-1.5 text-xs text-ink-secondary"
            >
              <span
                className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}

      <CardContent className="flex-1 pt-1">
        {isEmpty ? (
          <EmptyState title={emptyTitle} description={emptyDescription} className="py-8" />
        ) : (
          <div className={cn('w-full', heightClass)}>{children}</div>
        )}
      </CardContent>

      {footer && (
        <div className="border-t border-border-subtle px-5 py-2.5 text-xs text-ink-muted">
          {footer}
        </div>
      )}
    </Card>
  );
}

export interface TooltipPayloadItem {
  name?: string | number;
  value?: string | number;
  color?: string;
  dataKey?: string | number;
}

export interface ChartTooltipProps {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
  label?: string | number;
  valueSuffix?: string;
}

/**
 * Custom Recharts tooltip styled with crisp borders, warm surface, and tabular numerals.
 */
export function ChartTooltipContent({
  active,
  payload,
  label,
  valueSuffix = '',
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="min-w-[160px] rounded-[var(--mp-radius-sm)] border border-border-strong bg-popover px-3 py-2 text-xs shadow-[var(--mp-shadow-md)]">
      {label !== undefined && (
        <div className="mb-1.5 border-b border-border-subtle pb-1 font-semibold text-ink">
          {String(label)}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${String(entry.dataKey ?? idx)}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-ink-secondary">
              <span
                className="h-2 w-2 rounded-[2px] shrink-0"
                style={{ backgroundColor: entry.color ?? 'var(--mp-orange)' }}
              />
              {String(entry.name ?? entry.dataKey ?? 'Value')}
            </span>
            <span className="font-semibold text-ink tabular-nums">
              {typeof entry.value === 'number'
                ? entry.value.toLocaleString()
                : String(entry.value ?? '')}
              {valueSuffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
