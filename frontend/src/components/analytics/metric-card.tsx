import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export interface MetricCardProps {
  label: string;
  value: string;
  delta?: string;
  trend?: 'up' | 'down' | 'neutral';
  periodLabel?: string;
  tooltip?: string;
  accent?: 'default' | 'orange' | 'blue' | 'green' | 'magenta';
  icon?: ReactNode;
  sparkline?: number[];
  className?: string;
}

/**
 * Clean KPI metric card with restrained surface styling and tabular numerals.
 */
export function MetricCard({
  label,
  value,
  delta,
  trend = 'neutral',
  periodLabel = 'vs prior 30 days',
  tooltip,
  accent = 'default',
  icon,
  sparkline,
  className,
}: MetricCardProps) {
  const badgeVariant = trend === 'up' ? 'green' : trend === 'down' ? 'red' : 'neutral';
  const TrendIcon = trend === 'up' ? ArrowUpRight : trend === 'down' ? ArrowDownRight : Minus;

  return (
    <Card className={cn('relative overflow-hidden p-4 sm:p-5', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
          <span>{label}</span>
          {tooltip && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={`About ${label}`}
                  className="text-ink-muted hover:text-ink cursor-pointer"
                >
                  <Info className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{tooltip}</TooltipContent>
            </Tooltip>
          )}
        </div>
        {icon && (
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--mp-radius-sm)] bg-subtle/80 text-ink-muted">
            {icon}
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-3">
        <span className="text-2xl sm:text-[28px] font-semibold tracking-tight text-ink tabular-nums leading-none">
          {value}
        </span>

        {sparkline && sparkline.length > 1 && <MiniSparkline data={sparkline} accent={accent} />}
      </div>

      {(delta || periodLabel) && (
        <div className="mt-3 flex items-center gap-2">
          {delta && (
            <Badge variant={badgeVariant} className="tabular-nums font-medium">
              <TrendIcon className="h-3 w-3" />
              {delta}
            </Badge>
          )}
          <span className="text-xs text-ink-muted truncate">{periodLabel}</span>
        </div>
      )}
    </Card>
  );
}

function MiniSparkline({
  data,
  accent,
}: {
  data: number[];
  accent: NonNullable<MetricCardProps['accent']>;
}) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 64;
  const height = 22;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeColor =
    accent === 'orange'
      ? 'var(--mp-orange)'
      : accent === 'blue'
        ? 'var(--mp-blue)'
        : accent === 'green'
          ? 'var(--mp-green)'
          : accent === 'magenta'
            ? 'var(--mp-magenta)'
            : 'var(--mp-text-secondary)';

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="shrink-0"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
