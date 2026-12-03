import { ArrowUpRight, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { AiSparkIllustration } from '@/components/brand/illustrations';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface AiInsightCardProps {
  title: string;
  summary: string;
  tag?: string;
  confidence?: string;
  metrics?: Array<{ label: string; value: string }>;
  action?: ReactNode;
  className?: string;
}

/**
 * Distinct editorial AI Analyst callout card with purple/magenta/mint personality.
 */
export function AiInsightCard({
  title,
  summary,
  tag = 'AI Signal Brief',
  confidence = '94% confidence',
  metrics,
  action,
  className,
}: AiInsightCardProps) {
  return (
    <Card
      variant="mint"
      className={cn('relative overflow-hidden p-5 border-border-strong/80', className)}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <AiSparkIllustration />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="purple">
                <Sparkles className="h-3 w-3" />
                {tag}
              </Badge>
              <Badge variant="outline" className="tabular-nums">
                {confidence}
              </Badge>
            </div>
            <h3 className="text-base font-semibold tracking-tight text-ink">{title}</h3>
            <p className="text-sm text-ink-secondary leading-relaxed max-w-2xl">{summary}</p>
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {metrics && metrics.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-brand-green-border/50 pt-3.5 sm:grid-cols-3">
          {metrics.map((m) => (
            <div key={m.label} className="space-y-0.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {m.label}
              </div>
              <div className="inline-flex items-center gap-1 text-sm font-bold text-ink tabular-nums">
                {m.value}
                <ArrowUpRight className="h-3.5 w-3.5 text-brand-green" />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
