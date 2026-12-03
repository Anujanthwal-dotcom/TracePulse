import { Search, X } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

/**
 * Base text input with crisp border, subtle surface well, and blue focus ring.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-9 w-full rounded-[var(--mp-radius-sm)] border border-border bg-surface px-3 py-1.5 text-sm text-ink shadow-[var(--mp-shadow-xs)] transition-colors placeholder:text-ink-muted hover:border-border-strong focus-visible:outline-none focus-visible:border-brand-blue focus-visible:ring-2 focus-visible:ring-brand-blue/20 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export interface SearchInputProps extends Omit<InputProps, 'type'> {
  shortcut?: string;
  onClear?: () => void;
}

/**
 * Search field with leading magnifying glass, optional clear button, and kbd shortcut hint.
 */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, shortcut, value, onClear, ...props }, ref) => {
    const hasValue = typeof value === 'string' && value.length > 0;

    return (
      <div className={cn('relative flex items-center', className)}>
        <Search className="pointer-events-none absolute left-2.5 h-4 w-4 text-ink-muted" />
        <Input
          ref={ref}
          type="search"
          value={value}
          className={cn('pl-8.5', shortcut || hasValue ? 'pr-14' : 'pr-3')}
          {...props}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {hasValue && onClear && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search"
              className="rounded-[var(--mp-radius-xs)] p-0.5 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          {shortcut && !hasValue && (
            <kbd className="hidden sm:inline-flex items-center rounded-[var(--mp-radius-xs)] border border-border bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
              {shortcut}
            </kbd>
          )}
        </div>
      </div>
    );
  },
);
SearchInput.displayName = 'SearchInput';
