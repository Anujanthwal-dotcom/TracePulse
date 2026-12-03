import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, LogOut, Monitor, Moon, Plus, Shield, Sun, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  ErrorState,
  Input,
  Skeleton,
  Switch,
} from '@/components';
import type { ThemeMode } from '@/design-system/tokens';
import { useAuth, useLogoutMutation } from '@/features/auth/hooks/use-auth';
import { useTheme } from '@/hooks';
import { normalizeApiError } from '@/lib/api/error-handler';
import { useUiStore } from '@/stores/ui-store';
import {
  useCreateOrganizationMutation,
  useOrganizationMembers,
  useOrganizations,
  useUpdateProfileMutation,
  useUserProfile,
} from '../hooks/use-settings';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
});

const organizationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name must be at least 2 characters').max(120),
});

export function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { activeOrganizationId, setActiveOrganizationId } = useAuth();
  const logoutMutation = useLogoutMutation();
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);

  const digestEnabled = useUiStore((s) => s.digestEnabled);
  const anomalyAlerts = useUiStore((s) => s.anomalyAlerts);
  const compactTables = useUiStore((s) => s.compactTables);
  const setDigestEnabled = useUiStore((s) => s.setDigestEnabled);
  const setAnomalyAlerts = useUiStore((s) => s.setAnomalyAlerts);
  const setCompactTables = useUiStore((s) => s.setCompactTables);

  const profileQuery = useUserProfile();
  const orgsQuery = useOrganizations();
  const membersQuery = useOrganizationMembers(activeOrganizationId);
  const updateProfileMutation = useUpdateProfileMutation();
  const createOrgMutation = useCreateOrganizationMutation();

  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: profileQuery.data?.name ?? '' },
  });

  useEffect(() => {
    if (profileQuery.data?.name) {
      profileForm.reset({ name: profileQuery.data.name });
    }
  }, [profileQuery.data?.name, profileForm]);

  const orgForm = useForm<z.infer<typeof organizationSchema>>({
    resolver: zodResolver(organizationSchema),
    defaultValues: { name: '' },
  });

  const handleProfileSave = async (values: z.infer<typeof profileSchema>) => {
    await updateProfileMutation.mutateAsync(values.name);
  };

  const handleCreateOrg = async (values: z.infer<typeof organizationSchema>) => {
    await createOrgMutation.mutateAsync({ name: values.name });
    orgForm.reset();
  };

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-ink-muted" />
              Account Profile
            </CardTitle>
            <CardDescription>Update your display name and review your account email.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {profileQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : profileQuery.isError ? (
            <ErrorState
              message={normalizeApiError(profileQuery.error).message}
              onRetry={() => void profileQuery.refetch()}
            />
          ) : (
            <form
              onSubmit={profileForm.handleSubmit(handleProfileSave)}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <label htmlFor="settings-email" className="text-xs font-semibold text-ink">
                  Email address
                </label>
                <Input id="settings-email" value={profileQuery.data?.email ?? ''} disabled />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="settings-name" className="text-xs font-semibold text-ink">
                  Display name
                </label>
                <div className="flex gap-2">
                  <Input
                    id="settings-name"
                    aria-invalid={Boolean(profileForm.formState.errors.name)}
                    {...profileForm.register('name')}
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? 'Saving...' : 'Save'}
                  </Button>
                </div>
                {profileForm.formState.errors.name && (
                  <p className="text-xs text-brand-red">
                    {profileForm.formState.errors.name.message}
                  </p>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      {/* Organization Workspaces */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-ink-muted" />
              Organizations &amp; Workspaces
            </CardTitle>
            <CardDescription>
              Switch active organization context or create a new workspace.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {orgsQuery.isLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : (
            <div className="space-y-2">
              {(orgsQuery.data ?? []).map((org) => {
                const isActive = org.id === activeOrganizationId;
                return (
                  <div
                    key={org.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--mp-radius-sm)] border border-border px-3 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink">{org.name}</div>
                      <div className="font-mono text-xs text-ink-muted">{org.slug}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="neutral">{org.role}</Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant={isActive ? 'blue' : 'outline'}
                        onClick={() => setActiveOrganizationId(org.id)}
                      >
                        {isActive ? 'Active' : 'Switch'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {membersQuery.data && membersQuery.data.length > 0 && (
            <div className="border-t border-border-subtle pt-3 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Active Workspace Members ({membersQuery.data.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {membersQuery.data.map((member) => (
                  <Badge key={member.id} variant="outline">
                    {member.user.name} · {member.role}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={orgForm.handleSubmit(handleCreateOrg)}
            className="flex flex-col gap-2 border-t border-border-subtle pt-4 sm:flex-row"
          >
            <Input
              placeholder="New organization name..."
              aria-label="New organization name"
              {...orgForm.register('name')}
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={createOrgMutation.isPending}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" />
              {createOrgMutation.isPending ? 'Creating...' : 'Create Workspace'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Theme Appearance */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Theme Appearance</CardTitle>
            <CardDescription>
              Switch between warm off-white light mode, deep charcoal dark mode, or OS preference.
            </CardDescription>
          </div>
          <Badge variant="blue" className="capitalize">
            Active: {resolvedTheme}
          </Badge>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
            <Button
              key={mode}
              variant={theme === mode ? 'primary' : 'outline'}
              onClick={() => setTheme(mode)}
            >
              {mode === 'light' && <Sun className="h-4 w-4" />}
              {mode === 'dark' && <Moon className="h-4 w-4" />}
              {mode === 'system' && <Monitor className="h-4 w-4" />}
              <span className="capitalize">{mode}</span>
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Workspace Preferences */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Workspace Preferences</CardTitle>
            <CardDescription>
              Customize your display and alert preferences for this browser.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-border-subtle">
          <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
            <div>
              <div className="text-sm font-medium text-ink">Weekly Incident Digest</div>
              <div className="text-xs text-ink-muted">
                Show weekly reliability and latency summary highlights in your workspace.
              </div>
            </div>
            <Switch checked={digestEnabled} onCheckedChange={setDigestEnabled} />
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <div>
              <div className="text-sm font-medium text-ink">Anomaly Highlight Badges</div>
              <div className="text-xs text-ink-muted">
                Highlight sharp latency spikes and error-rate anomalies across telemetry charts.
              </div>
            </div>
            <Switch checked={anomalyAlerts} onCheckedChange={setAnomalyAlerts} />
          </div>
          <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
            <div>
              <div className="text-sm font-medium text-ink">Compact Table Density</div>
              <div className="text-xs text-ink-muted">
                Prefer tighter row padding in analytical tables.
              </div>
            </div>
            <Switch checked={compactTables} onCheckedChange={setCompactTables} />
          </div>
        </CardContent>
      </Card>

      {/* Session Security */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-ink-muted" />
              Session Security
            </CardTitle>
            <CardDescription>
              Sign out and revoke active sessions across all browsers and devices.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => setConfirmLogoutAll(true)}
          >
            <LogOut className="h-4 w-4" />
            Sign out all sessions
          </Button>
        </CardHeader>
      </Card>

      <ConfirmDialog
        open={confirmLogoutAll}
        onOpenChange={setConfirmLogoutAll}
        title="Sign out of all sessions?"
        description="This signs you out of every active session for your account across all browsers and devices."
        confirmLabel="Sign out everywhere"
        destructive
        isLoading={logoutMutation.isPending}
        onConfirm={() => {
          setConfirmLogoutAll(false);
          logoutMutation.mutate(true);
        }}
      />
    </div>
  );
}
