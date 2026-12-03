import { cn } from '@/lib/utils';

export interface LogoProps {
  collapsed?: boolean;
  className?: string;
}

/**
 * TracePulse geometric brand mark + wordmark.
 */
export function TracePulseLogo({ collapsed = false, className }: LogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--mp-radius-sm)] bg-brand-orange">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M3 13.5H7.2L9.8 6.5L13.6 17.5L16.4 10.5L18.2 13.5H21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19.5" cy="6.5" r="2" fill="currentColor" />
        </svg>
      </div>
      {!collapsed && (
        <span className="text-[16px] font-semibold tracking-tight text-ink">
          Trace<span className="text-brand-orange">Pulse</span>
        </span>
      )}
    </div>
  );
}

/**
 * Playful geometric signal-hedgehog mascot inspired by PostHog's editorial charm.
 */
export function PulseMascotIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className={cn('h-24 w-30', className)}>
      {/* Background mint badge */}
      <rect
        x="10"
        y="14"
        width="100"
        height="72"
        rx="10"
        fill="var(--mp-bg-mint)"
        stroke="var(--mp-border-strong)"
        strokeWidth="1.5"
      />
      {/* Subtle grid dots */}
      <circle cx="24" cy="28" r="1.5" fill="var(--mp-border-strong)" />
      <circle cx="96" cy="28" r="1.5" fill="var(--mp-border-strong)" />
      <circle cx="24" cy="72" r="1.5" fill="var(--mp-border-strong)" />
      {/* Signal spikes / playful geometric spines */}
      <path
        d="M34 52L27 39L42 43L43 29L55 38L64 25L71 39L84 33L80 48"
        fill="var(--mp-orange)"
        stroke="var(--mp-text-primary)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Body */}
      <path
        d="M33 58C33 47 44 40 60 40C76 40 87 48 87 58C87 65 81 69 74 69H44C37 69 33 64 33 58Z"
        fill="var(--mp-bg-surface)"
        stroke="var(--mp-text-primary)"
        strokeWidth="1.75"
      />
      {/* Friendly analyst glasses */}
      <rect
        x="62"
        y="48"
        width="10"
        height="7"
        rx="2"
        fill="var(--mp-blue-soft)"
        stroke="var(--mp-blue)"
        strokeWidth="1.5"
      />
      <rect
        x="75"
        y="48"
        width="10"
        height="7"
        rx="2"
        fill="var(--mp-blue-soft)"
        stroke="var(--mp-blue)"
        strokeWidth="1.5"
      />
      <line x1="72" y1="51.5" x2="75" y2="51.5" stroke="var(--mp-blue)" strokeWidth="1.5" />
      {/* Nose */}
      <circle cx="88" cy="57" r="2.5" fill="var(--mp-text-primary)" />
      {/* Mini trend bar on chest */}
      <rect x="44" y="56" width="3" height="7" rx="1" fill="var(--mp-green)" />
      <rect x="49" y="53" width="3" height="10" rx="1" fill="var(--mp-orange)" />
      <rect x="54" y="50" width="3" height="13" rx="1" fill="var(--mp-blue)" />
    </svg>
  );
}

/**
 * Geometric spot illustration for empty analytics states.
 */
export function EmptySignalIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 128 88" fill="none" aria-hidden="true" className={cn('h-20 w-28', className)}>
      <rect
        x="16"
        y="12"
        width="96"
        height="64"
        rx="8"
        fill="var(--mp-bg-subtle)"
        stroke="var(--mp-border-strong)"
        strokeWidth="1.5"
      />
      <line x1="28" y1="60" x2="100" y2="60" stroke="var(--mp-border-strong)" strokeWidth="1.5" />
      <rect
        x="34"
        y="42"
        width="10"
        height="18"
        rx="2"
        fill="var(--mp-bg-sage)"
        stroke="var(--mp-border-strong)"
        strokeWidth="1.25"
      />
      <rect
        x="51"
        y="34"
        width="10"
        height="26"
        rx="2"
        fill="var(--mp-bg-mint)"
        stroke="var(--mp-green)"
        strokeWidth="1.25"
      />
      <rect
        x="68"
        y="46"
        width="10"
        height="14"
        rx="2"
        fill="var(--mp-blue-soft)"
        stroke="var(--mp-blue)"
        strokeWidth="1.25"
      />
      <rect
        x="85"
        y="26"
        width="10"
        height="34"
        rx="2"
        fill="var(--mp-orange-soft)"
        stroke="var(--mp-orange)"
        strokeWidth="1.25"
        strokeDasharray="3 2"
      />
      <circle cx="90" cy="20" r="5" fill="var(--mp-magenta)" />
      <path
        d="M88.5 20L90 21.5L92.5 18.5"
        stroke="#fff"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Geometric spot illustration for AI Analyst insight cards.
 */
export function AiSparkIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('h-11 w-11 shrink-0', className)}
    >
      <rect
        x="6"
        y="6"
        width="52"
        height="52"
        rx="8"
        fill="var(--mp-purple-soft)"
        stroke="var(--mp-purple-border)"
        strokeWidth="1.5"
      />
      <path
        d="M32 16L35.2 26.8L46 30L35.2 33.2L32 44L28.8 33.2L18 30L28.8 26.8L32 16Z"
        fill="var(--mp-purple)"
      />
      <circle cx="46" cy="18" r="3" fill="var(--mp-magenta)" />
      <circle cx="19" cy="45" r="2.5" fill="var(--mp-orange)" />
    </svg>
  );
}
