import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--mp-radius-sm)] text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-orange text-white border border-[var(--mp-orange-lip)] shadow-[var(--mp-shadow-primary)] hover:bg-brand-orange-hover active:translate-y-[1px] active:shadow-none',
        secondary:
          'bg-surface text-ink border border-border-strong shadow-[var(--mp-shadow-tactile)] hover:bg-subtle active:translate-y-[1px] active:shadow-none',
        outline:
          'bg-transparent text-ink border border-border hover:bg-subtle hover:border-border-strong',
        ghost: 'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink',
        soft: 'bg-mint text-ink border border-brand-green-border/60 hover:bg-sage',
        blue: 'bg-brand-blue-soft text-brand-blue border border-brand-blue-border hover:bg-brand-blue hover:text-white',
        destructive:
          'bg-brand-red text-white border border-brand-red shadow-[var(--mp-shadow-xs)] hover:opacity-90 active:translate-y-[1px]',
      },
      size: {
        xs: 'h-7 px-2.5 text-xs',
        sm: 'h-8 px-3 text-xs',
        md: 'h-9 px-4 text-sm',
        lg: 'h-10 px-5 text-sm font-semibold',
        icon: 'h-9 w-9',
        'icon-sm': 'h-8 w-8',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);
