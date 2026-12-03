import {
  Activity,
  Bell,
  Check,
  ChevronRight,
  Copy,
  Download,
  Filter,
  Info,
  Layers,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AiInsightCard,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  ChartContainer,
  ChartSkeleton,
  ChartTooltipContent,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  FilterBar,
  Input,
  MetricCard,
  MetricCardSkeleton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  PulseMascotIllustration,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components';
const SERVICE_HEALTH_SAMPLE_ROWS = [
  {
    id: 'svc-1',
    service: 'checkout-api',
    env: 'production',
    status: 'Degraded',
    rps: '1,420/s',
    p95: '312ms',
    errorRate: '4.2%',
    trend: 'down' as const,
    stack: ['FastAPI', 'PostgreSQL', 'Redis'],
  },
  {
    id: 'svc-2',
    service: 'auth-gateway',
    env: 'production',
    status: 'Healthy',
    rps: '2,890/s',
    p95: '42ms',
    errorRate: '0.1%',
    trend: 'up' as const,
    stack: ['Python', 'JWT', 'Redis'],
  },
  {
    id: 'svc-3',
    service: 'telemetry-worker',
    env: 'production',
    status: 'Healthy',
    rps: '5,120/s',
    p95: '88ms',
    errorRate: '0.2%',
    trend: 'up' as const,
    stack: ['ARQ', 'Polars', 'MinIO'],
  },
];

const TELEMETRY_TREND_SERIES = [
  { month: '10:00', totalRequests: 24000, errorCount: 180 },
  { month: '10:15', totalRequests: 28500, errorCount: 210 },
  { month: '10:30', totalRequests: 31200, errorCount: 490 },
  { month: '10:45', totalRequests: 29800, errorCount: 320 },
  { month: '11:00', totalRequests: 34100, errorCount: 195 },
];

const SERVICE_LATENCY_SERIES = [
  { service: 'auth-gw', p95Ms: 42 },
  { service: 'checkout', p95Ms: 312 },
  { service: 'orders', p95Ms: 145 },
  { service: 'billing', p95Ms: 198 },
  { service: 'worker', p95Ms: 88 },
];
import {
  CHART_SERIES_META,
  COLOR_PALETTE,
  RADIUS_TOKENS,
  SHADOW_TOKENS,
  SPACING_TOKENS,
  TYPOGRAPHY_SCALE,
  type ThemeMode,
} from '@/design-system/tokens';
import { useChartTheme, useTheme } from '@/hooks';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { id: 'colors', label: '1. Brand Palette' },
  { id: 'themes', label: '2. Light & Dark' },
  { id: 'typography', label: '3. Typography' },
  { id: 'buttons', label: '4. Buttons' },
  { id: 'navigation', label: '5. Navigation' },
  { id: 'cards', label: '6. Cards' },
  { id: 'tables', label: '7. Tables' },
  { id: 'forms', label: '8. Form Controls' },
  { id: 'badges', label: '9. Badges & Signals' },
  { id: 'charts', label: '10. Chart Styles' },
  { id: 'overlays', label: '11. Dialogs & Popovers' },
  { id: 'states', label: '12. Empty & Loading' },
] as const;

/**
 * `/design-system` visual source of truth demonstrating all TracePulse tokens and UI components.
 */
export function DesignSystemPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const chartTheme = useChartTheme();

  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [searchSample, setSearchSample] = useState('TypeScript');
  const [selectSample, setSelectSample] = useState('90d');
  const [switchEnabled, setSwitchEnabled] = useState(true);
  const [checkboxChecked, setCheckboxChecked] = useState(true);
  const [selectedTableRow, setSelectedTableRow] = useState<string>('c1');
  const [navTab, setNavTab] = useState('overview');
  const [dropdownIncludeRemote, setDropdownIncludeRemote] = useState(true);
  const [dropdownIncludeContract, setDropdownIncludeContract] = useState(false);
  const [filterChips, setFilterChips] = useState([
    { id: 'remote', label: 'Remote', active: true },
    { id: 'ai', label: 'AI / ML', active: true },
    { id: 'staff', label: 'Staff+', active: false },
  ]);

  const copyCssVar = (cssVar: string) => {
    void navigator.clipboard?.writeText(`var(${cssVar})`);
    setCopiedToken(cssVar);
    window.setTimeout(() => setCopiedToken(null), 1400);
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Showcase Header */}
      <div className="relative overflow-hidden rounded-[var(--mp-radius-lg)] border border-border-strong bg-surface p-6 sm:p-8 shadow-[var(--mp-shadow-sm)]">
        <div className="mp-dot-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="orange">Design System v1.0</Badge>
              <Badge variant="mint" dot>
                PostHog Spirit · Linear Discipline · Stripe Clarity
              </Badge>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-ink">
              TracePulse <span className="mp-highlight-underline">Visual</span> Language
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              Centralized tokens, accessible Radix/shadcn primitives, Recharts theme mappings, and
              playful-yet-disciplined analytics components. Everything here drives the production
              SaaS UI across light and dark modes.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                <Button
                  key={mode}
                  variant={theme === mode ? 'blue' : 'outline'}
                  size="sm"
                  onClick={() => setTheme(mode)}
                >
                  {mode === 'light' && <Sun className="h-3.5 w-3.5" />}
                  {mode === 'dark' && <Moon className="h-3.5 w-3.5" />}
                  {mode === 'system' && <Monitor className="h-3.5 w-3.5" />}
                  <span className="capitalize">{mode}</span>
                </Button>
              ))}
              <span className="ml-1 text-xs text-ink-muted">
                Active surface: <strong className="text-ink">{resolvedTheme}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start lg:self-center rounded-[var(--mp-radius-md)] border border-border bg-canvas/85 p-4">
            <PulseMascotIllustration />
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-ink">Signal Mascot</div>
              <p className="text-ink-secondary max-w-[180px] leading-snug">
                Vector artwork binds directly to CSS color tokens for crisp theme adaptation.
              </p>
            </div>
          </div>
        </div>

        {/* Sticky-like Anchor Index */}
        <div className="relative mt-6 flex flex-wrap gap-1.5 border-t border-border-subtle pt-4">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="rounded-[var(--mp-radius-xs)] border border-border bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-brand-blue-border hover:bg-brand-blue-soft hover:text-brand-blue transition-colors"
            >
              {section.label}
            </a>
          ))}
        </div>
      </div>

      {/* 1. Brand Color Palette */}
      <ShowcaseSection
        id="colors"
        number="01"
        title="Brand Color Palette & Semantic Tokens"
        description="Warm off-white and soft mint/sage neutrals establish calm analytical ground; bright orange, electric blue, green, magenta, and purple appear purposefully."
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {COLOR_PALETTE.map((swatch) => (
            <Card key={swatch.cssVar} className="overflow-hidden">
              <div
                className="h-16 w-full border-b border-border flex items-end justify-between p-2.5"
                style={{ backgroundColor: `var(${swatch.cssVar})` }}
              >
                <span className="rounded-[var(--mp-radius-xs)] bg-surface/90 px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink border border-border">
                  {swatch.category}
                </span>
                <button
                  type="button"
                  onClick={() => copyCssVar(swatch.cssVar)}
                  className="inline-flex items-center gap-1 rounded-[var(--mp-radius-xs)] bg-surface/90 px-1.5 py-0.5 font-mono text-[10px] text-ink border border-border hover:border-border-strong cursor-pointer"
                >
                  {copiedToken === swatch.cssVar ? (
                    <>
                      <Check className="h-3 w-3 text-brand-green" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      {swatch.cssVar}
                    </>
                  )}
                </button>
              </div>
              <div className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{swatch.name}</span>
                </div>
                <p className="text-xs text-ink-secondary leading-snug">{swatch.role}</p>
                <div className="pt-1.5 flex items-center gap-3 font-mono text-[11px] text-ink-muted">
                  <span>Light: {swatch.lightHex}</span>
                  <span>Dark: {swatch.darkHex}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Spacing, Radius, Shadow Tokens */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 pt-2">
          <Card>
            <CardHeader>
              <CardTitle>Spacing Scale (4px baseline)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {SPACING_TOKENS.map((sp) => (
                <div key={sp.name} className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-ink-secondary w-20">{sp.name}</span>
                  <div className="flex-1">
                    <div
                      className="h-2.5 rounded-[2px] bg-brand-orange/80"
                      style={{ width: sp.px }}
                    />
                  </div>
                  <span className="font-mono text-ink-muted tabular-nums">{sp.px}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Moderate Corner Radii</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {RADIUS_TOKENS.map((rad) => (
                <div key={rad.name} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-6 w-6 border border-border-strong bg-mint"
                      style={{ borderRadius: rad.value }}
                    />
                    <span className="font-mono text-ink">{rad.name}</span>
                  </div>
                  <span className="text-ink-muted truncate">{rad.usage}</span>
                  <span className="font-mono text-ink-secondary tabular-nums">{rad.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Restrained Elevation & Shadows</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {SHADOW_TOKENS.map((sh) => (
                <div key={sh.name} className="flex items-center justify-between gap-3 text-xs">
                  <div
                    className="h-7 w-14 rounded-[var(--mp-radius-xs)] border border-border bg-surface"
                    style={{ boxShadow: `var(${sh.cssVar})` }}
                  />
                  <span className="font-mono text-ink">{sh.name}</span>
                  <span className="text-ink-muted text-right truncate">{sh.usage}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </ShowcaseSection>

      {/* 2. Light and Dark Themes */}
      <ShowcaseSection
        id="themes"
        number="02"
        title="Light & Dark Theme Parity"
        description="Both themes preserve warm editorial contrast and restrained surface hierarchy. Compare light and dark token blocks side-by-side or toggle the live viewport above."
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-[var(--mp-radius-md)] border border-[#D3D6CA] bg-[#F3F4EE] p-5 text-[#151515] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6C6F68]">
                Light Surface Spec
              </span>
              <span className="rounded bg-[#E3EFE6] border border-[#8AC9A5] px-2 py-0.5 text-xs font-medium text-[#217A4B]">
                +14.2% Hiring
              </span>
            </div>
            <div className="rounded-[var(--mp-radius-sm)] border border-[#D3D6CA] bg-[#FDFDFB] p-4 space-y-2">
              <div className="text-base font-bold">Warm Off-White + Soft Mint</div>
              <p className="text-xs text-[#4A4C47]">
                Primary canvas #F3F4EE pairs with #FDFDFB card wells and crisp #D3D6CA borders.
              </p>
              <div className="flex gap-2 pt-1">
                <span className="rounded bg-[#F54E00] px-2.5 py-1 text-xs font-medium text-white">
                  Primary CTA
                </span>
                <span className="rounded bg-[#E7EFFE] border border-[#93B8FD] px-2.5 py-1 text-xs font-medium text-[#1D4ED8]">
                  Selected
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-[var(--mp-radius-md)] border border-[#31352D] bg-[#131512] p-5 text-[#F2F3ED] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#84897E]">
                Dark Surface Spec
              </span>
              <span className="rounded bg-[#19291F] border border-[#45B076]/40 px-2 py-0.5 text-xs font-medium text-[#45B076]">
                +14.2% Hiring
              </span>
            </div>
            <div className="rounded-[var(--mp-radius-sm)] border border-[#31352D] bg-[#1B1E19] p-4 space-y-2">
              <div className="text-base font-bold">Deep Warm Charcoal + Forest Mint</div>
              <p className="text-xs text-[#B9BDB3]">
                Canvas #131512 pairs with #1B1E19 cards and calibrated #FF621A / #60A5FA accents.
              </p>
              <div className="flex gap-2 pt-1">
                <span className="rounded bg-[#FF621A] px-2.5 py-1 text-xs font-medium text-white">
                  Primary CTA
                </span>
                <span className="rounded bg-[#3B82F6]/20 border border-[#60A5FA]/40 px-2.5 py-1 text-xs font-medium text-[#60A5FA]">
                  Selected
                </span>
              </div>
            </div>
          </div>
        </div>
      </ShowcaseSection>

      {/* 3. Typography */}
      <ShowcaseSection
        id="typography"
        number="03"
        title="Typography Hierarchy & Tabular Numerals"
        description="Inter Variable powers clean UI hierarchy while JetBrains Mono anchors technical identifiers and tabular-nums keeps metric columns aligned."
      >
        <Card>
          <CardContent className="divide-y divide-border-subtle pt-5">
            <div className="pb-5 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Expressive Highlighted Heading Pattern
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Track <span className="text-brand-orange">high-signal</span> engineering demand with{' '}
                <span className="mp-highlight-underline">zero visual noise</span>.
              </h2>
            </div>

            {TYPOGRAPHY_SCALE.map((item) => (
              <div
                key={item.name}
                className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
              >
                <div className="w-48 shrink-0">
                  <div className="text-xs font-semibold text-ink">{item.name}</div>
                  <div className="font-mono text-[11px] text-ink-muted">{item.specs}</div>
                </div>
                <div className={cn('flex-1 text-ink', item.className)}>{item.sample}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      </ShowcaseSection>

      {/* 4. Buttons and Variants */}
      <ShowcaseSection
        id="buttons"
        number="04"
        title="Buttons & Tactile Actions"
        description="Primary buttons carry TracePulse's signature orange with a crisp bottom lip; secondary actions stay grounded in neutral surfaces."
      >
        <Card>
          <CardContent className="pt-5 space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Variants
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">
                  <Plus className="h-4 w-4" />
                  Primary Action
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="soft">Soft Mint</Button>
                <Button variant="blue">Electric Blue</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4" />
                  Destructive
                </Button>
                <Button variant="primary" disabled>
                  Disabled
                </Button>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Sizes & Icon Controls
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="xs">Extra Small</Button>
                <Button size="sm">Small</Button>
                <Button size="md">Medium Default</Button>
                <Button size="lg">
                  <Download className="h-4 w-4" />
                  Large Export
                </Button>
                <Button variant="outline" size="icon" aria-label="Refresh">
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="icon-sm" aria-label="Filter">
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </ShowcaseSection>

      {/* 5. Navigation */}
      <ShowcaseSection
        id="navigation"
        number="05"
        title="Navigation, Breadcrumbs & Tabs"
        description="Electric blue active indicators mark the current destination clearly without relying on oversized gradients or OS chrome."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Sidebar Item States & Breadcrumbs</CardTitle>
              <CardDescription>Default, hover, and electric-blue active state</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-1.5 rounded-[var(--mp-radius-sm)] border border-border bg-subtle/60 px-3 py-2 text-xs">
                <span className="text-ink-muted">TracePulse</span>
                <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
                <span className="text-ink-muted">Services</span>
                <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
                <span className="font-semibold text-ink">checkout-api</span>
              </div>

              <div className="w-60 rounded-[var(--mp-radius-sm)] border border-border bg-sidebar p-2 space-y-1">
                <div className="flex items-center gap-2.5 rounded-[var(--mp-radius-sm)] bg-brand-blue-soft border border-brand-blue-border/70 px-2.5 py-2 text-sm font-medium text-brand-blue">
                  <Activity className="h-4 w-4" />
                  <span>Overview</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-[var(--mp-radius-sm)] px-2.5 py-2 text-sm font-medium text-ink-secondary hover:bg-surface/80 hover:text-ink cursor-pointer">
                  <TrendingUp className="h-4 w-4 text-ink-muted" />
                  <span>Technology Trends</span>
                </div>
                <div className="flex items-center justify-between rounded-[var(--mp-radius-sm)] px-2.5 py-2 text-sm font-medium text-ink-secondary hover:bg-surface/80 hover:text-ink cursor-pointer">
                  <span className="inline-flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-ink-muted" />
                    <span>AI Analyst</span>
                  </span>
                  <Badge variant="purple" className="px-1.5 py-0 text-[10px]">
                    Beta
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Segmented & Underline Tabs</CardTitle>
              <CardDescription>
                Switch between compact chart pills and page-level underline tabs
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Tabs value={navTab} onValueChange={setNavTab}>
                <TabsList variant="pill">
                  <TabsTrigger value="overview" variant="pill">
                    Overview
                  </TabsTrigger>
                  <TabsTrigger value="demand" variant="pill">
                    Demand
                  </TabsTrigger>
                  <TabsTrigger value="salary" variant="pill">
                    Compensation
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="text-xs text-ink-secondary">
                  Segmented pill tabs fit cleanly inside chart headers and toolbar controls.
                </TabsContent>
                <TabsContent value="demand" className="text-xs text-ink-secondary">
                  Demand view groups open roles by engineering specialization.
                </TabsContent>
                <TabsContent value="salary" className="text-xs text-ink-secondary">
                  Compensation view normalizes base + equity bands in USD.
                </TabsContent>
              </Tabs>

              <Tabs defaultValue="signals">
                <TabsList variant="underline">
                  <TabsTrigger value="signals" variant="underline">
                    Market Signals
                  </TabsTrigger>
                  <TabsTrigger value="clusters" variant="underline">
                    Skill Clusters
                  </TabsTrigger>
                  <TabsTrigger value="cohorts" variant="underline">
                    Company Cohorts
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="signals" className="text-xs text-ink-secondary">
                  Underline tabs feature an orange baseline indicator for top-level page views.
                </TabsContent>
                <TabsContent value="clusters" className="text-xs text-ink-secondary">
                  Skill clusters highlight co-occurring requirements across postings.
                </TabsContent>
                <TabsContent value="cohorts" className="text-xs text-ink-secondary">
                  Company cohorts compare startup vs. enterprise hiring pace.
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </ShowcaseSection>

      {/* 6. Cards */}
      <ShowcaseSection
        id="cards"
        number="06"
        title="Cards, KPI Metrics & AI Callouts"
        description="Structured rectangular containers with top accent bars, sparklines, and selective mint highlights."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Tracked Postings"
            value="148,920"
            delta="+14.2%"
            trend="up"
            accent="orange"
            tooltip="Active engineering job listings indexed."
            sparkline={[32, 38, 35, 42, 48, 54, 62]}
          />
          <MetricCard
            label="AI Skill Penetration"
            value="24.5%"
            delta="+5.8 pts"
            trend="up"
            accent="blue"
            sparkline={[12, 14, 15, 17, 20, 22, 24.5]}
          />
          <MetricCard
            label="Net Hiring Velocity"
            value="1.38×"
            delta="Steady"
            trend="neutral"
            accent="green"
            sparkline={[1.3, 1.32, 1.35, 1.34, 1.37, 1.38]}
          />
          <MetricCard
            label="Avg. Days Open"
            value="29.4d"
            delta="-3.2d"
            trend="down"
            accent="magenta"
            sparkline={[35, 34, 33, 32, 31, 30, 29.4]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 pt-1">
          <Card variant="default">
            <CardHeader>
              <CardTitle>Default Surface Card</CardTitle>
              <Layers className="h-4 w-4 text-ink-muted" />
            </CardHeader>
            <CardContent className="text-xs text-ink-secondary">
              Crisp border with subtle elevation for standard dashboard blocks.
            </CardContent>
            <CardFooter>
              <span>Updated 5m ago</span>
              <span className="font-mono">var(--mp-bg-surface)</span>
            </CardFooter>
          </Card>

          <Card variant="mint">
            <CardHeader>
              <CardTitle>Soft Mint Callout Card</CardTitle>
              <Badge variant="green">Featured</Badge>
            </CardHeader>
            <CardContent className="text-xs text-ink-secondary">
              Reserved for high-signal takeaways, live status summaries, and AI analyst highlights.
            </CardContent>
            <CardFooter className="border-brand-green-border/40">
              <span>Editorial tint</span>
              <span className="font-mono">var(--mp-bg-mint)</span>
            </CardFooter>
          </Card>

          <Card variant="interactive">
            <CardHeader>
              <CardTitle>Interactive Drilldown Card</CardTitle>
              <ChevronRight className="h-4 w-4 text-ink-muted" />
            </CardHeader>
            <CardContent className="text-xs text-ink-secondary">
              Hovering strengthens the border and elevation for clickable report cards.
            </CardContent>
            <CardFooter>
              <span>Click-ready</span>
              <span className="font-mono">hover:shadow-md</span>
            </CardFooter>
          </Card>
        </div>

        <AiInsightCard
          title="Sample AI Analyst Executive Callout"
          summary="AI infrastructure hiring rose 31% quarter-over-quarter while traditional CRUD frontend volume plateaued, creating an asymmetric premium for engineers pairing TypeScript with evaluation tooling."
          metrics={[
            { label: 'Signal Strength', value: 'High (0.94)' },
            { label: 'Sample Size', value: '18,400 roles' },
            { label: 'Median Premium', value: '+$28k/yr' },
          ]}
        />
      </ShowcaseSection>

      {/* 7. Tables */}
      <ShowcaseSection
        id="tables"
        number="07"
        title="Data Tables & Tabular Alignment"
        description="High-density analytical tables with subtle row dividers, tabular numerals, stack tags, and click-to-select row highlighting."
      >
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Interactive Service Health Table</CardTitle>
              <CardDescription>
                Click any row to inspect the electric-blue selected row treatment
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-mono">
              Selected: {selectedTableRow}
            </Badge>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Throughput</TableHead>
                  <TableHead className="text-right">p95 Latency</TableHead>
                  <TableHead className="text-right">Error Rate</TableHead>
                  <TableHead>Stack</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SERVICE_HEALTH_SAMPLE_ROWS.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={selectedTableRow === row.id ? 'selected' : undefined}
                    onClick={() => setSelectedTableRow(row.id)}
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="font-semibold text-ink">{row.service}</div>
                      <div className="text-xs text-ink-muted">{row.env}</div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={row.status === 'Healthy' ? 'green' : 'amber'}
                        dot
                      >
                        {row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {row.rps}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {row.p95}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge
                        variant={row.trend === 'up' ? 'green' : 'red'}
                        className="tabular-nums"
                      >
                        {row.errorRate}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {row.stack.map((tech) => (
                          <Badge key={tech} variant="neutral">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </ShowcaseSection>

      {/* 8. Form Controls */}
      <ShowcaseSection
        id="forms"
        number="08"
        title="Form Controls, Inputs & Filter Bars"
        description="Crisp inputs, accessible Radix select dropdowns, switches, checkboxes, and composable filter toolbars."
      >
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <label htmlFor="ds-text-input" className="text-xs font-semibold text-ink">
                  Standard Input
                </label>
                <Input id="ds-text-input" placeholder="e.g., Staff Platform Engineer" />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="ds-search-input" className="text-xs font-semibold text-ink">
                  Search Input with Clear & Shortcut
                </label>
                <SearchInput
                  id="ds-search-input"
                  value={searchSample}
                  onChange={(e) => setSearchSample(e.target.value)}
                  onClear={() => setSearchSample('')}
                  shortcut="⌘K"
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-ink block">Time Window Select</span>
                <Select value={selectSample} onValueChange={setSelectSample}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose timeframe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30d">Last 30 days</SelectItem>
                    <SelectItem value="90d">Last 90 days</SelectItem>
                    <SelectItem value="180d">Last 6 months</SelectItem>
                    <SelectItem value="365d">Trailing 12 months</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="ds-switch"
                    className="text-xs font-medium text-ink cursor-pointer"
                  >
                    Live anomaly alerts
                  </label>
                  <Switch
                    id="ds-switch"
                    checked={switchEnabled}
                    onCheckedChange={setSwitchEnabled}
                  />
                </div>
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id="ds-checkbox"
                    checked={checkboxChecked}
                    onCheckedChange={(v) => setCheckboxChecked(v === true)}
                  />
                  <label
                    htmlFor="ds-checkbox"
                    className="text-xs font-medium text-ink cursor-pointer"
                  >
                    Include verified salary bands only
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          <FilterBar
            searchValue={searchSample}
            onSearchChange={setSearchSample}
            activeCount={filterChips.filter((c) => c.active).length}
            onReset={() => setFilterChips((prev) => prev.map((c) => ({ ...c, active: false })))}
            chips={filterChips}
            onChipToggle={(id) =>
              setFilterChips((prev) =>
                prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)),
              )
            }
            controls={
              <Select value={selectSample} onValueChange={setSelectSample}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                </SelectContent>
              </Select>
            }
          />
        </div>
      </ShowcaseSection>

      {/* 9. Badges and Indicators */}
      <ShowcaseSection
        id="badges"
        number="09"
        title="Badges & Status Indicators"
        description="Semantic pill badges for trends, categories, AI confidence, and live ingestion status."
      >
        <Card>
          <CardContent className="pt-5 flex flex-wrap items-center gap-2.5">
            <Badge variant="neutral">Neutral Metadata</Badge>
            <Badge variant="mint" dot>
              Mint Highlight
            </Badge>
            <Badge variant="orange" dot>
              Surging Demand
            </Badge>
            <Badge variant="blue">Selected Segment</Badge>
            <Badge variant="green" pulse>
              Pipeline Live
            </Badge>
            <Badge variant="magenta">Emerging Stack</Badge>
            <Badge variant="purple">
              <Sparkles className="h-3 w-3" />
              AI Generated
            </Badge>
            <Badge variant="amber">Needs Review</Badge>
            <Badge variant="red">-4.2% Contraction</Badge>
            <Badge variant="outline">Outline Tag</Badge>
          </CardContent>
        </Card>
      </ShowcaseSection>

      {/* 10. Chart Styles */}
      <ShowcaseSection
        id="charts"
        number="10"
        title="Chart Styles & Unified Palette"
        description="Consistent Recharts palette tokens across light and dark themes, dashed grids, clean axes, and tabular tooltips."
      >
        <div className="flex flex-wrap items-center gap-3 pb-1">
          {CHART_SERIES_META.map((series, idx) => (
            <div
              key={series.key}
              className="inline-flex items-center gap-2 rounded-[var(--mp-radius-xs)] border border-border bg-card px-2.5 py-1 text-xs"
            >
              <span
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: chartTheme.series[idx] }}
              />
              <span className="font-medium text-ink">{series.label}</span>
              <span className="font-mono text-[11px] text-ink-muted">{series.cssVar}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartContainer
            title="Time-Series Area Visualization"
            description="Primary orange & electric blue series with soft gradient fills"
            legend={[
              { label: 'Requests', color: chartTheme.series[0] },
              { label: 'Errors', color: chartTheme.series[1] },
            ]}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={TELEMETRY_TREND_SERIES}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: chartTheme.axis, fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: chartTheme.axis, fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`}
                />
                <RechartsTooltip content={<ChartTooltipContent />} />
                <Area
                  type="monotone"
                  dataKey="totalRequests"
                  name="Requests"
                  stroke={chartTheme.series[0]}
                  strokeWidth={2.25}
                  fill={chartTheme.series[0]}
                  fillOpacity={0.14}
                />
                <Area
                  type="monotone"
                  dataKey="errorCount"
                  name="Errors"
                  stroke={chartTheme.series[1]}
                  strokeWidth={2}
                  fill={chartTheme.series[1]}
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </ChartContainer>

          <ChartContainer
            title="Service p95 Latency Bar Chart"
            description="Clean rounded top caps with restrained green & magenta highlights"
            legend={[
              { label: 'p95 Latency (ms)', color: chartTheme.series[2] },
            ]}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={SERVICE_LATENCY_SERIES}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="service"
                  tick={{ fill: chartTheme.axis, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: chartTheme.axis, fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v}ms`}
                />
                <RechartsTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey="p95Ms"
                  name="p95 Latency (ms)"
                  fill={chartTheme.series[2]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </ShowcaseSection>

      {/* 11. Dialogs and Popovers */}
      <ShowcaseSection
        id="overlays"
        number="11"
        title="Dialogs, Popovers, Menus & Tooltips"
        description="Accessible Radix overlays styled with crisp borders, moderate radius, and restrained elevation."
      >
        <Card>
          <CardContent className="pt-5 flex flex-wrap items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="primary">Open Snapshot Dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Save Market Benchmark Snapshot</DialogTitle>
                  <DialogDescription>
                    Lock the current filter combination and export a shareable report for your
                    engineering leadership team.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 py-1">
                  <div className="space-y-1">
                    <label htmlFor="snap-name" className="text-xs font-semibold text-ink">
                      Snapshot Name
                    </label>
                    <Input id="snap-name" defaultValue="Q4 AI Platform Hiring Cohort" />
                  </div>
                  <div className="rounded-[var(--mp-radius-sm)] border border-border bg-mint/60 p-3 text-xs text-ink-secondary">
                    Includes 4,218 organizations and 148,920 normalized postings.
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Cancel</Button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button variant="primary">Save Snapshot</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary">
                  <Bell className="h-4 w-4" />
                  Open Alert Popover
                </Button>
              </PopoverTrigger>
              <PopoverContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">Threshold Rule</span>
                    <Badge variant="green">Active</Badge>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    Notify workspace whenever a tracked skill rises more than 15% week-over-week.
                  </p>
                </div>
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Filter className="h-4 w-4" />
                  Cohort Options
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>Employment Types</DropdownMenuLabel>
                <DropdownMenuCheckboxItem
                  checked={dropdownIncludeRemote}
                  onCheckedChange={(v) => setDropdownIncludeRemote(v === true)}
                >
                  Remote-eligible roles
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  checked={dropdownIncludeContract}
                  onCheckedChange={(v) => setDropdownIncludeContract(v === true)}
                >
                  Contract / fractional roles
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>Reset cohort defaults</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost">
                  <Info className="h-4 w-4" />
                  Hover for Tooltip
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Normalized weekly counts exclude duplicate cross-posted listings.
              </TooltipContent>
            </Tooltip>
          </CardContent>
        </Card>
      </ShowcaseSection>

      {/* 12. Empty and Loading States */}
      <ShowcaseSection
        id="states"
        number="12"
        title="Empty & Loading States"
        description="Playful geometric SVG illustrations greet empty queries while structured skeletons mirror real dashboard geometry."
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <EmptyState
            illustration="signal"
            title="No postings match your current stack filter"
            description="Try removing one technology constraint or widening the observation window from 30 to 90 days."
            action={
              <Button variant="primary" size="sm">
                Clear Active Filters
              </Button>
            }
            secondaryAction={
              <Button variant="outline" size="sm">
                View All Stacks
              </Button>
            }
          />

          <EmptyState
            illustration="mascot"
            title="Ask TracePulse AI Investigation"
            description="Investigate latency regressions, correlate error logs with spans, and identify root causes."
            action={
              <Button variant="blue" size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Run Sample Prompt
              </Button>
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 pt-2">
          <MetricCardSkeleton />
          <ChartSkeleton heightClass="h-40" />
          <TableSkeleton rows={3} />
        </div>
      </ShowcaseSection>
    </div>
  );
}

function ShowcaseSection({
  id,
  number,
  title,
  description,
  children,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 space-y-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-brand-orange">{number}</span>
          <h2 className="text-xl font-bold tracking-tight text-ink">{title}</h2>
        </div>
        <p className="text-sm text-ink-secondary max-w-3xl">{description}</p>
      </div>
      {children}
    </section>
  );
}
