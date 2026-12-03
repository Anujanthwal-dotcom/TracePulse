/**
 * Centralized Design Tokens for TracePulse
 * Single TypeScript source of truth synchronized with `src/styles/tokens.css`.
 */

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ColorSwatchToken {
  name: string;
  token: string;
  cssVar: string;
  lightHex: string;
  darkHex: string;
  role: string;
  category: 'surface' | 'ink' | 'brand' | 'semantic';
}

export const COLOR_PALETTE: ColorSwatchToken[] = [
  {
    name: 'Warm Off-White Canvas',
    token: 'bg-canvas',
    cssVar: '--mp-bg-canvas',
    lightHex: '#F3F4EE',
    darkHex: '#131512',
    role: 'Primary application viewport background',
    category: 'surface',
  },
  {
    name: 'Sidebar Rail',
    token: 'bg-sidebar',
    cssVar: '--mp-bg-sidebar',
    lightHex: '#ECEEE6',
    darkHex: '#171A16',
    role: 'Left navigation rail & secondary framing',
    category: 'surface',
  },
  {
    name: 'Elevated Surface',
    token: 'bg-surface',
    cssVar: '--mp-bg-surface',
    lightHex: '#FDFDFB',
    darkHex: '#1B1E19',
    role: 'Cards, data tables, charts, dialogs',
    category: 'surface',
  },
  {
    name: 'Soft Mint Green',
    token: 'bg-mint',
    cssVar: '--mp-bg-mint',
    lightHex: '#E3EFE6',
    darkHex: '#19291F',
    role: 'Highlighted callouts, active state wells',
    category: 'surface',
  },
  {
    name: 'Pale Sage Green',
    token: 'bg-sage',
    cssVar: '--mp-bg-sage',
    lightHex: '#D7E2D8',
    darkHex: '#212C24',
    role: 'Editorial badges, section tags, secondary fills',
    category: 'surface',
  },
  {
    name: 'Deep Charcoal Ink',
    token: 'text-ink',
    cssVar: '--mp-text-primary',
    lightHex: '#151515',
    darkHex: '#F2F3ED',
    role: 'Headings, KPI figures, high-contrast copy',
    category: 'ink',
  },
  {
    name: 'Muted Metadata Ink',
    token: 'text-ink-muted',
    cssVar: '--mp-text-muted',
    lightHex: '#6C6F68',
    darkHex: '#84897E',
    role: 'Axis labels, timestamps, breadcrumbs',
    category: 'ink',
  },
  {
    name: 'Signature Orange',
    token: 'brand-orange',
    cssVar: '--mp-orange',
    lightHex: '#F54E00',
    darkHex: '#FF621A',
    role: 'Primary CTAs, focus emphasis, hero chart series',
    category: 'brand',
  },
  {
    name: 'Electric Blue',
    token: 'brand-blue',
    cssVar: '--mp-blue',
    lightHex: '#1D4ED8',
    darkHex: '#60A5FA',
    role: 'Selected states, active navigation, links',
    category: 'brand',
  },
  {
    name: 'Restrained Green',
    token: 'brand-green',
    cssVar: '--mp-green',
    lightHex: '#217A4B',
    darkHex: '#45B076',
    role: 'Positive hiring deltas & healthy indicators',
    category: 'semantic',
  },
  {
    name: 'Accent Magenta',
    token: 'brand-magenta',
    cssVar: '--mp-magenta',
    lightHex: '#BE26C9',
    darkHex: '#E26EE5',
    role: 'Selective visual highlights & category tags',
    category: 'brand',
  },
  {
    name: 'Accent Purple',
    token: 'brand-purple',
    cssVar: '--mp-purple',
    lightHex: '#6D28D9',
    darkHex: '#A78BFA',
    role: 'AI Analyst highlights & secondary series',
    category: 'brand',
  },
  {
    name: 'Warning Amber',
    token: 'brand-amber',
    cssVar: '--mp-amber',
    lightHex: '#C27803',
    darkHex: '#FBBF24',
    role: 'Volatility notices & threshold warnings',
    category: 'semantic',
  },
  {
    name: 'Negative Crimson',
    token: 'brand-red',
    cssVar: '--mp-red',
    lightHex: '#DC2626',
    darkHex: '#F87171',
    role: 'Hiring contractions & destructive actions',
    category: 'semantic',
  },
];

export const TYPOGRAPHY_SCALE = [
  {
    name: 'Display Hero',
    className: 'text-3xl sm:text-4xl font-bold tracking-tight leading-[1.12]',
    specs: '36px · 700 · -0.025em',
    sample: 'Observability with real signal.',
  },
  {
    name: 'Page Title (H1)',
    className: 'text-2xl font-bold tracking-tight leading-[1.2]',
    specs: '24px · 700 · -0.02em',
    sample: 'Service Reliability Overview',
  },
  {
    name: 'Section Heading (H2)',
    className: 'text-lg font-semibold tracking-tight leading-[1.3]',
    specs: '18px · 600 · -0.015em',
    sample: 'Latency & Error Rate Velocity',
  },
  {
    name: 'Card Title (H3)',
    className: 'text-sm font-semibold leading-[1.4]',
    specs: '14px · 600 · 0em',
    sample: 'Active OpenTelemetry Spans by Service',
  },
  {
    name: 'Body Copy',
    className: 'text-sm leading-relaxed text-ink-secondary',
    specs: '14px · 400 · 1.6',
    sample: 'Tracks verified OpenTelemetry spans, logs, and metrics across production services.',
  },
  {
    name: 'Compact Metadata',
    className: 'text-xs font-medium text-ink-muted',
    specs: '12px · 500 · 1.4',
    sample: 'Updated 14m ago · 90-day rolling window',
  },
  {
    name: 'Analytics KPI Numeral',
    className: 'text-3xl font-bold tracking-tight tabular-nums',
    specs: '30px · 700 · tabular-nums',
    sample: '148,920',
  },
  {
    name: 'Monospace Identifier',
    className: 'font-mono text-xs',
    specs: '12px · JetBrains Mono',
    sample: 'tp_svc_checkout_api_v2',
  },
] as const;

export const SPACING_TOKENS = [
  { name: 'space-1', cssVar: '--mp-space-1', rem: '0.25rem', px: '4px' },
  { name: 'space-2', cssVar: '--mp-space-2', rem: '0.5rem', px: '8px' },
  { name: 'space-3', cssVar: '--mp-space-3', rem: '0.75rem', px: '12px' },
  { name: 'space-4', cssVar: '--mp-space-4', rem: '1rem', px: '16px' },
  { name: 'space-6', cssVar: '--mp-space-6', rem: '1.5rem', px: '24px' },
  { name: 'space-8', cssVar: '--mp-space-8', rem: '2rem', px: '32px' },
  { name: 'space-10', cssVar: '--mp-space-10', rem: '2.5rem', px: '40px' },
] as const;

export const RADIUS_TOKENS = [
  {
    name: 'radius-xs',
    cssVar: '--mp-radius-xs',
    value: '4px',
    usage: 'Badges, kbd tags, checkboxes',
  },
  {
    name: 'radius-sm',
    cssVar: '--mp-radius-sm',
    value: '6px',
    usage: 'Buttons, inputs, nav items',
  },
  {
    name: 'radius-md',
    cssVar: '--mp-radius-md',
    value: '8px',
    usage: 'Cards, chart containers, popovers',
  },
  {
    name: 'radius-lg',
    cssVar: '--mp-radius-lg',
    value: '10px',
    usage: 'Dialogs, spotlight banners',
  },
  {
    name: 'radius-full',
    cssVar: '--mp-radius-full',
    value: '9999px',
    usage: 'Status dots, pills, avatars',
  },
] as const;

export const SHADOW_TOKENS = [
  { name: 'shadow-xs', cssVar: '--mp-shadow-xs', usage: 'Inputs & compact buttons' },
  { name: 'shadow-sm', cssVar: '--mp-shadow-sm', usage: 'Standard dashboard cards' },
  { name: 'shadow-md', cssVar: '--mp-shadow-md', usage: 'Dropdowns, tooltips, popovers' },
  { name: 'shadow-lg', cssVar: '--mp-shadow-lg', usage: 'Modal dialogs & command palettes' },
  {
    name: 'shadow-primary',
    cssVar: '--mp-shadow-primary',
    usage: 'Tactile orange primary button lip',
  },
] as const;

export const CHART_PALETTE = {
  light: {
    series: ['#F54E00', '#1D4ED8', '#217A4B', '#BE26C9', '#6D28D9', '#C27803'],
    grid: '#E1E3D9',
    axis: '#6C6F68',
    tooltipBg: '#FDFDFB',
    tooltipBorder: '#D3D6CA',
    tooltipText: '#151515',
  },
  dark: {
    series: ['#FF6B2B', '#60A5FA', '#45B076', '#E26EE5', '#A78BFA', '#FBBF24'],
    grid: '#292D26',
    axis: '#84897E',
    tooltipBg: '#1B1E19',
    tooltipBorder: '#31352D',
    tooltipText: '#F2F3ED',
  },
} as const;

export const CHART_SERIES_META = [
  { key: 'primary', label: 'Primary Demand', cssVar: '--mp-chart-1' },
  { key: 'secondary', label: 'AI / ML Roles', cssVar: '--mp-chart-2' },
  { key: 'growth', label: 'Verified Growth', cssVar: '--mp-chart-3' },
  { key: 'highlight', label: 'Emerging Stack', cssVar: '--mp-chart-4' },
  { key: 'forecast', label: 'AI Forecast', cssVar: '--mp-chart-5' },
  { key: 'benchmark', label: 'Market Median', cssVar: '--mp-chart-6' },
] as const;
