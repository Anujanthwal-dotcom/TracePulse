import { cva } from 'class-variance-authority';

export const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[var(--mp-radius-xs)] border px-2 py-0.5 text-xs font-medium leading-tight whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        neutral: 'bg-subtle text-ink-secondary border-border',
        mint: 'bg-mint text-ink border-brand-green-border/70',
        orange: 'bg-brand-orange-soft text-brand-orange border-brand-orange-border',
        blue: 'bg-brand-blue-soft text-brand-blue border-brand-blue-border',
        green: 'bg-brand-green-soft text-brand-green border-brand-green-border',
        magenta: 'bg-brand-magenta-soft text-brand-magenta border-brand-magenta-border',
        purple: 'bg-brand-purple-soft text-brand-purple border-brand-purple-border',
        amber: 'bg-brand-amber-soft text-brand-amber border-brand-amber-border',
        red: 'bg-brand-red-soft text-brand-red border-brand-red-border',
        outline: 'bg-transparent text-ink-secondary border-border-strong',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);
