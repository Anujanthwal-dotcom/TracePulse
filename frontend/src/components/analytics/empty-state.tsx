import type { ReactNode } from 'react';
import { EmptySignalIllustration, PulseMascotIllustration } from '@/components/brand/illustrations';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  title: string;
  description: string;
  illustration?: 'signal' | 'mascot' | ReactNode;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
}

/**
 * Playful yet disciplined empty state container with custom geometric SVG artwork.
 */
export function EmptyState({
  title,
  description,
  illustration = 'signal',
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  const artwork =
    illustration === 'signal' ? (
      <EmptySignalIllustration />
    ) : illustration === 'mascot' ? (
      <PulseMascotIllustration />
    ) : (
      illustration
    );

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--mp-radius-lg)] border border-border-subtle bg-subtle/20 px-6 py-8 text-center',
        className,
      )}
    >
      <div className="mb-3 opacity-85">{artwork}</div>
      <h3 className="text-sm font-semibold tracking-tight text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-ink-muted leading-relaxed">{description}</p>
      {(action || secondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
