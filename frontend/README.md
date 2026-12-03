# TracePulse Web Application (`frontend/`)

React + TypeScript + Vite frontend for **TracePulse**, integrated with the unified Python FastAPI backend (`backend/`) and built on the TracePulse design system.

## Architecture

```text
frontend/src/
├── app/
│   ├── layouts/         # AppShell (collapsible sidebar, workspace selector, ⌘K search, header)
│   ├── providers/       # ThemeProvider, TanStack QueryClientProvider, AuthBootstrap, Toaster
│   └── router/          # Lazy-loaded routes, ProtectedRoute, GuestRoute
├── components/
│   ├── analytics/       # MetricCard, ChartContainer, FilterBar, EmptyState, AiInsightCard, Recharts wrappers
│   ├── brand/           # TracePulseLogo & geometric SVG illustrations
│   ├── data-display/    # TanStack DataTable, PaginationControls, ErrorState
│   └── ui/              # Radix-backed shadcn/ui primitives + Toaster + ConfirmDialog
├── design-system/       # Centralized color, typography, spacing, and chart palette tokens
├── features/
│   ├── auth/            # Login, registration, Zod schemas, RHF forms, in-memory token store
│   ├── overview/        # Observability KPI & service health summary dashboard
│   ├── applications/    # Monitored applications and OpenTelemetry targets
│   ├── services/        # Service health, error rate, and latency percentiles
│   ├── logs/            # Centralized structured logs explorer
│   ├── metrics/         # Telemetry metrics explorer
│   ├── traces/          # Distributed OpenTelemetry trace viewer
│   ├── alerts/          # Alert rule management
│   ├── incidents/       # Incident timeline and status tracking
│   ├── ai-investigation/# Async AI root-cause investigation backed by Python ARQ worker
│   └── settings/        # Account profile, organizations, theme, and local UI preferences
├── hooks/               # Theme, chart theme, debounce, toast hooks
├── lib/
│   ├── api/             # Fetch client (HttpOnly refresh retry), endpoints, error normalization, types
│   └── constants/       # API base URL, severity badge map, incident labels
├── stores/              # Zustand authStore (memory-only) & uiStore (non-sensitive UI prefs)
└── styles/tokens.css    # Semantic light/dark CSS custom properties
```

## Authentication & Security

- Access tokens are stored **only in memory** (`useAuthStore`)—never in `localStorage` or `sessionStorage`.
- Refresh tokens are handled via backend-managed **HttpOnly cookies** (`tp_refresh_token`) using `credentials: 'include'`.
- `apiClient` deduplicates concurrent `401` refresh calls and retries the original request once automatically.

## Environment Configuration

Copy [`frontend/.env.example`](.env.example):

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## Commands

```bash
# Development server (http://localhost:5173)
pnpm --filter @tracepulse/web dev

# Production build, typecheck, lint, format
pnpm --filter @tracepulse/web build
pnpm --filter @tracepulse/web typecheck
pnpm --filter @tracepulse/web lint
pnpm --filter @tracepulse/web format:check

# Unit & component tests (Vitest + React Testing Library)
pnpm --filter @tracepulse/web test
```
