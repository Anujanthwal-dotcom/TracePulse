import { Filter, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface FilterChip {
  id: string;
  label: string;
  active?: boolean;
}

export interface FilterBarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  controls?: ReactNode;
  chips?: FilterChip[];
  onChipToggle?: (id: string) => void;
  activeCount?: number;
  onReset?: () => void;
  className?: string;
}

/**
 * Reusable analytics filter bar combining search, select dropdowns, and quick-toggle chips.
 */
export function FilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search roles, skills, companies...',
  controls,
  chips,
  onChipToggle,
  activeCount = 0,
  onReset,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-[var(--mp-radius-lg)] border border-border-subtle bg-card/80 px-3.5 py-3',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        {onSearchChange && (
          <SearchInput
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            onClear={() => onSearchChange('')}
            placeholder={searchPlaceholder}
            className="w-full sm:w-64 lg:w-72"
          />
        )}

        {controls && <div className="flex flex-wrap items-center gap-2">{controls}</div>}

        <div className="ml-auto flex items-center gap-2">
          {activeCount > 0 && (
            <Badge variant="neutral" className="tabular-nums">
              <Filter className="h-3 w-3" />
              {activeCount} active
            </Badge>
          )}
          {onReset && activeCount > 0 && (
            <Button variant="ghost" size="sm" onClick={onReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {chips && chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border-subtle/70 pt-2.5">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => onChipToggle?.(chip.id)}
              className={cn(
                'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                chip.active
                  ? 'border-brand-orange-border bg-brand-orange-soft text-brand-orange'
                  : 'border-border-subtle bg-subtle/40 text-ink-secondary hover:border-border-strong hover:text-ink',
              )}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
