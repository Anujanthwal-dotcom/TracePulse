import type * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Base loading placeholder block aligned to TracePulse's neutral palette.
 */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-[var(--mp-radius-sm)] bg-subtle border border-border-subtle/50',
        className,
      )}
      {...props}
    />
  );
}

export function MetricCardSkeleton() {
  return (
    <div className="rounded-[var(--mp-radius-md)] border border-border bg-card p-5 shadow-[var(--mp-shadow-sm)] space-y-3">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-5 w-14" />
      </div>
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-3 w-40" />
    </div>
  );
}

export function ChartSkeleton({ heightClass = 'h-64' }: { heightClass?: string }) {
  return (
    <div className="rounded-[var(--mp-radius-md)] border border-border bg-card p-5 shadow-[var(--mp-shadow-sm)] space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3 w-64" />
        </div>
        <Skeleton className="h-8 w-24" />
      </div>
      <div className={cn('flex items-end gap-2 pt-4', heightClass)}>
        <Skeleton className="h-[45%] flex-1" />
        <Skeleton className="h-[68%] flex-1" />
        <Skeleton className="h-[54%] flex-1" />
        <Skeleton className="h-[82%] flex-1" />
        <Skeleton className="h-[70%] flex-1" />
        <Skeleton className="h-[90%] flex-1" />
        <Skeleton className="h-[62%] flex-1" />
        <Skeleton className="h-[78%] flex-1" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-[var(--mp-radius-md)] border border-border bg-card overflow-hidden shadow-[var(--mp-shadow-sm)]">
      <div className="border-b border-border bg-subtle/60 px-4 py-3 flex gap-4">
        <Skeleton className="h-3.5 w-32" />
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-3.5 w-20 ml-auto" />
      </div>
      <div className="divide-y divide-border-subtle">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="px-4 py-3.5 flex items-center gap-4">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-4 w-20 ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
