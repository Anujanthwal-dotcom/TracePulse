import {
  AlertTriangle,
  Bell,
  Bot,
  LayoutDashboard,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  badge?: string;
  description: string;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    label: 'Overview',
    path: '/overview',
    icon: LayoutDashboard,
    description: 'Registered services and per-service logs, metrics, and traces',
  },
  {
    label: 'AI Investigation',
    path: '/ai-investigation',
    icon: Bot,
    badge: 'AI',
    description: 'Root-cause incident investigation powered by live telemetry',
  },
  {
    label: 'Alerts',
    path: '/alerts',
    icon: Bell,
    description: 'Threshold and anomaly alert rule configuration',
  },
  {
    label: 'Incidents',
    path: '/incidents',
    icon: AlertTriangle,
    description: 'Production incident timelines and root-cause summaries',
  },
];

export const SYSTEM_NAV_ITEMS: NavItem[] = [
  {
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    description: 'Account profile, workspaces, and theme preferences',
  },
];

export const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV_ITEMS, ...SYSTEM_NAV_ITEMS];
