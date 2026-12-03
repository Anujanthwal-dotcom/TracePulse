import {
  Check,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  SearchInput,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TracePulseLogo,
} from '@/components';
import { useInvestigationHistory } from '@/features/ai-investigation/hooks/use-ai-investigation';
import { useAuth, useLogoutMutation } from '@/features/auth/hooks/use-auth';
import { useOrganizations } from '@/features/settings/hooks/use-settings';
import { useTheme } from '@/hooks';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui-store';
import { ALL_NAV_ITEMS, PRIMARY_NAV_ITEMS, type NavItem } from './navigation';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const triggerNewQuery = useUiStore((state) => state.triggerNewQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeThreadId =
    location.pathname === '/ai-investigation' ? searchParams.get('thread') : null;

  const { resolvedTheme, toggleTheme } = useTheme();
  const { user, activeOrganizationId, setActiveOrganizationId } = useAuth();
  const logoutMutation = useLogoutMutation();
  const orgsQuery = useOrganizations();
  const historyQuery = useInvestigationHistory(activeOrganizationId);

  const isInvestigationRoute = location.pathname === '/ai-investigation';
  const activeRoute =
    ALL_NAV_ITEMS.find((item) => location.pathname.startsWith(item.path)) ?? PRIMARY_NAV_ITEMS[0];

  const isNestedDetail =
    location.pathname !== activeRoute.path && location.pathname.startsWith(`${activeRoute.path}/`);
  const nestedDetailLabel = isNestedDetail
    ? decodeURIComponent(location.pathname.slice(activeRoute.path.length + 1)) || 'Detail'
    : null;

  const dashboardNavItems = PRIMARY_NAV_ITEMS.filter((item) => item.path !== '/ai-investigation');

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleNewInvestigation = () => {
    triggerNewQuery();
    setMobileMenuOpen(false);
    void navigate('/ai-investigation');
  };

  const filteredNavItems = ALL_NAV_ITEMS.filter(
    (item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const initials = (user?.name ?? 'TP')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const activeOrg = orgsQuery.data?.find((org) => org.id === activeOrganizationId);
  const recentInvestigations = historyQuery.data?.data ?? [];

  const renderSidebarContent = (collapsed: boolean, onMobileClose?: () => void) => (
    <>
      <div
        className={cn(
          'flex h-13 shrink-0 items-center px-3',
          collapsed ? 'justify-center' : 'justify-between',
        )}
      >
        {!collapsed && (
          <button
            type="button"
            onClick={() => {
              onMobileClose?.();
              void navigate('/overview');
            }}
            className="focus-visible:outline-none cursor-pointer"
          >
            <TracePulseLogo />
          </button>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onMobileClose ?? toggleSidebar}
              aria-label={
                onMobileClose
                  ? 'Close navigation menu'
                  : collapsed
                    ? 'Expand sidebar'
                    : 'Collapse sidebar'
              }
              className="rounded-[var(--mp-radius-sm)] p-1.5 text-ink-muted transition-colors hover:bg-subtle hover:text-ink cursor-pointer"
            >
              {onMobileClose ? (
                <X className="h-4 w-4" />
              ) : collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">
            {onMobileClose ? 'Close menu' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="px-2.5 pt-1 pb-2 space-y-0.5 shrink-0">
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={handleNewInvestigation}
                aria-label="New investigation"
                className={cn(
                  'flex w-full items-center justify-center rounded-[var(--mp-radius-md)] p-2 transition-colors cursor-pointer',
                  isInvestigationRoute && !activeThreadId
                    ? 'bg-subtle text-ink'
                    : 'text-ink-secondary hover:bg-subtle/70 hover:text-ink',
                )}
              >
                <Plus className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">New investigation</TooltipContent>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={handleNewInvestigation}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-[var(--mp-radius-md)] px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer',
              isInvestigationRoute && !activeThreadId
                ? 'bg-subtle text-ink'
                : 'text-ink-secondary hover:bg-subtle/70 hover:text-ink',
            )}
          >
            <Plus className="h-4 w-4 shrink-0 text-ink-muted" />
            <span>New investigation</span>
          </button>
        )}

        <nav className="pt-1 space-y-0.5" aria-label="Primary navigation">
          {dashboardNavItems.map((item) => (
            <SidebarNavLink
              key={item.path}
              item={item}
              collapsed={collapsed}
              onNavigate={onMobileClose}
            />
          ))}
        </nav>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-2">
        {!collapsed && (
          <div className="border-t border-border-subtle/80 pt-3 space-y-1">
            <div className="px-2.5 pb-1 text-[11px] font-medium text-ink-muted">
              Recent investigations
            </div>
            {recentInvestigations.length === 0 ? (
              <p className="px-2.5 py-1.5 text-xs text-ink-muted/80">No investigations yet</p>
            ) : (
              recentInvestigations.slice(0, 15).map((item) => {
                const isSelected = isInvestigationRoute && activeThreadId === item.id;
                const isPending = item.status === 'PENDING' || item.status === 'PROCESSING';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onMobileClose?.();
                      void navigate(`/ai-investigation?thread=${encodeURIComponent(item.id)}`);
                    }}
                    className={cn(
                      'group flex w-full items-center gap-2 rounded-[var(--mp-radius-sm)] px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-subtle text-ink font-medium'
                        : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink',
                    )}
                    title={item.question}
                  >
                    <span
                      className={cn(
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        isPending
                          ? 'bg-brand-orange animate-pulse'
                          : item.status === 'FAILED'
                            ? 'bg-brand-red'
                            : 'border border-ink-muted/60',
                      )}
                    />
                    <span className="truncate">{item.question}</span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-border-subtle/80 p-2">
        <div
          className={cn(
            'flex items-center gap-1',
            collapsed ? 'flex-col justify-center' : 'justify-between',
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  'flex items-center gap-2.5 rounded-[var(--mp-radius-md)] p-1.5 text-left transition-colors hover:bg-subtle/70 cursor-pointer min-w-0',
                  !collapsed && 'flex-1',
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-subtle border border-border text-[11px] font-semibold text-ink">
                  {initials}
                </span>
                {!collapsed && (
                  <>
                    <div className="min-w-0 flex-1 leading-tight">
                      <div className="truncate text-[13px] font-medium text-ink">
                        {user?.name ?? 'User'}
                      </div>
                      <div className="truncate text-[11px] text-ink-muted">
                        {activeOrg?.name ?? 'Workspace'}
                      </div>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-60">
              <DropdownMenuLabel className="font-normal">
                <div className="text-xs font-semibold text-ink">{user?.name}</div>
                <div className="text-[11px] text-ink-muted truncate">{user?.email}</div>
              </DropdownMenuLabel>

              {orgsQuery.data && orgsQuery.data.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted py-1">
                    Workspace
                  </DropdownMenuLabel>
                  {orgsQuery.data.map((org) => (
                    <DropdownMenuItem
                      key={org.id}
                      onClick={() => setActiveOrganizationId(org.id)}
                      className="justify-between"
                    >
                      <span className="truncate">{org.name}</span>
                      {org.id === activeOrganizationId && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-brand-orange" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </>
              )}

              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  onMobileClose?.();
                  void navigate('/settings');
                }}
              >
                <Settings className="h-4 w-4 text-ink-muted" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  onMobileClose?.();
                  setHelpOpen(true);
                }}
              >
                <HelpCircle className="h-4 w-4 text-ink-muted" />
                Help &amp; Shortcuts
              </DropdownMenuItem>
              <DropdownMenuItem onClick={toggleTheme}>
                {resolvedTheme === 'dark' ? (
                  <Sun className="h-4 w-4 text-brand-amber" />
                ) : (
                  <Moon className="h-4 w-4 text-ink-muted" />
                )}
                {resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => logoutMutation.mutate(false)}
                className="text-brand-red focus:text-brand-red"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {!collapsed && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  className="text-ink-muted hover:text-ink"
                >
                  {resolvedTheme === 'dark' ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                Switch to {resolvedTheme === 'dark' ? 'light' : 'dark'} theme
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen w-full bg-canvas text-ink flex">
      <aside
        className={cn(
          'hidden md:flex flex-col shrink-0 border-r border-border-subtle bg-sidebar transition-[width] duration-200 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-14' : 'w-64',
        )}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-sidebar h-full shadow-[var(--mp-shadow-lg)]">
            {renderSidebarContent(false, () => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={cn(
            'sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6',
            isInvestigationRoute
              ? 'h-12 md:hidden bg-canvas/90 backdrop-blur-sm'
              : 'h-12 border-b border-border-subtle bg-canvas/90 backdrop-blur-sm',
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-[var(--mp-radius-sm)] p-1.5 text-ink-secondary hover:bg-subtle hover:text-ink md:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            {isInvestigationRoute ? (
              <span className="text-sm font-semibold text-ink md:hidden">TracePulse</span>
            ) : (
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0"
              >
                <NavLink
                  to="/overview"
                  className="font-medium text-ink-muted hover:text-ink transition-colors truncate"
                >
                  TracePulse
                </NavLink>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                <NavLink
                  to={activeRoute.path}
                  className={cn(
                    'truncate transition-colors',
                    isNestedDetail
                      ? 'font-medium text-ink-muted hover:text-ink'
                      : 'font-semibold text-ink',
                  )}
                >
                  {activeRoute.label}
                </NavLink>
                {isNestedDetail && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    <span className="font-semibold text-ink truncate">{nestedDetailLabel}</span>
                  </>
                )}
              </nav>
            )}
          </div>

          {!isInvestigationRoute && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleNewInvestigation}
              className="hidden sm:inline-flex text-xs text-ink-secondary hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" />
              Investigate with AI
            </Button>
          )}
        </header>

        {isInvestigationRoute ? (
          <main className="flex flex-1 flex-col">{children}</main>
        ) : (
          <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </main>
        )}
      </div>

      <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
        <DialogContent className="p-0 overflow-hidden gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Quick Navigation</DialogTitle>
            <DialogDescription>Jump to TracePulse observability views.</DialogDescription>
          </DialogHeader>
          <div className="border-b border-border p-3">
            <SearchInput
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder="Jump to logs, metrics, traces, services, incidents..."
            />
          </div>
          <div className="max-h-80 overflow-y-auto p-2 space-y-1">
            <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Navigation
            </div>
            {filteredNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => {
                    void navigate(item.path);
                    setSearchOpen(false);
                    setSearchQuery('');
                  }}
                  className="flex w-full items-center gap-3 rounded-[var(--mp-radius-sm)] px-3 py-2 text-left transition-colors hover:bg-subtle cursor-pointer"
                >
                  <Icon className="h-4 w-4 shrink-0 text-ink-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-ink">{item.label}</div>
                    <div className="text-xs text-ink-muted truncate">{item.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Help &amp; Keyboard Shortcuts</DialogTitle>
            <DialogDescription>Quick guide to TracePulse observability views.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-ink-secondary leading-relaxed">
            <p>
              <strong>Keyboard shortcut:</strong> Press{' '}
              <kbd className="rounded border border-border bg-subtle px-1.5 py-0.5 font-mono">
                ⌘K
              </kbd>{' '}
              or{' '}
              <kbd className="rounded border border-border bg-subtle px-1.5 py-0.5 font-mono">
                Ctrl+K
              </kbd>{' '}
              anywhere to jump across views.
            </p>
            <p>
              <strong>AI Investigation:</strong> Ask natural-language questions about latency
              spikes, failing services, and incidents backed by live OpenTelemetry data.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SidebarNavLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  const linkNode = (
    <NavLink
      to={item.path}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-2.5 rounded-[var(--mp-radius-md)] px-2.5 py-1.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-border-strong',
          collapsed && 'justify-center px-2 py-2',
          isActive
            ? 'bg-subtle text-ink'
            : 'text-ink-secondary hover:bg-subtle/60 hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              isActive ? 'text-ink' : 'text-ink-muted group-hover:text-ink',
            )}
          />
          {!collapsed && <span className="truncate flex-1">{item.label}</span>}
        </>
      )}
    </NavLink>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
        <TooltipContent side="right">{item.label}</TooltipContent>
      </Tooltip>
    );
  }

  return linkNode;
}
