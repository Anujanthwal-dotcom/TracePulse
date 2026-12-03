import { Check, Copy, KeyRound, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Skeleton,
} from '@/components';
import {
  useApiKeysList,
  useCreateApiKeyMutation,
  useRevokeApiKeyMutation,
} from '@/features/overview/hooks/use-overview';
import type { ApiKeyCreated, ApiKeySummary, ApplicationSummary } from '@/lib/api/types';

export interface ApplicationApiKeysDialogProps {
  application: ApplicationSummary | null;
  onOpenChange: (open: boolean) => void;
}

export function ApplicationApiKeysDialog({
  application,
  onOpenChange,
}: ApplicationApiKeysDialogProps) {
  const applicationId = application?.id ?? null;
  const keysQuery = useApiKeysList(applicationId);
  const createKeyMutation = useCreateApiKeyMutation(applicationId);
  const revokeKeyMutation = useRevokeApiKeyMutation(applicationId);

  const [keyName, setKeyName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [createdKey, setCreatedKey] = useState<ApiKeyCreated | null>(null);
  const [copied, setCopied] = useState(false);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeySummary | null>(null);

  const keys = keysQuery.data ?? [];

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setKeyName('');
      setNameError(null);
      setCreatedKey(null);
      setCopied(false);
      setKeyToRevoke(null);
    }
    onOpenChange(open);
  };

  const handleIssueKey = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!application) {
      return;
    }
    const trimmed = keyName.trim();
    if (trimmed.length < 2) {
      setNameError('Key name must be at least 2 characters.');
      return;
    }
    setNameError(null);
    const created = await createKeyMutation.mutateAsync({
      applicationId: application.id,
      name: trimmed,
    });
    setCreatedKey(created);
    setKeyName('');
    setCopied(false);
  };

  const handleCopyKey = async () => {
    if (!createdKey) {
      return;
    }
    await navigator.clipboard.writeText(createdKey.rawKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmRevoke = async () => {
    if (!keyToRevoke) {
      return;
    }
    await revokeKeyMutation.mutateAsync(keyToRevoke.id);
    setKeyToRevoke(null);
  };

  return (
    <>
      <Dialog open={Boolean(application)} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-ink-muted" />
              Ingestion API Keys
            </DialogTitle>
            <DialogDescription>
              {application
                ? `Manage OpenTelemetry ingestion keys for ${application.name} (${application.serviceName} · ${application.environment}).`
                : 'Manage OpenTelemetry ingestion keys.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleIssueKey} className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="Key label (e.g. prod-collector)"
              aria-label="API key name"
              disabled={createKeyMutation.isPending}
            />
            <Button
              type="submit"
              variant="primary"
              size="md"
              className="shrink-0"
              disabled={createKeyMutation.isPending}
            >
              <Plus className="h-4 w-4" />
              {createKeyMutation.isPending ? 'Issuing...' : 'Issue Key'}
            </Button>
          </form>
          {nameError && (
            <p role="alert" className="-mt-2 text-xs font-medium text-brand-red">
              {nameError}
            </p>
          )}

          {createdKey && (
            <div className="rounded-[var(--mp-radius-md)] border border-brand-green-border bg-mint/60 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  New key issued ({createdKey.name})
                </span>
                <Button type="button" variant="outline" size="xs" onClick={handleCopyKey}>
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-brand-green" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy key
                    </>
                  )}
                </Button>
              </div>
              <code className="block break-all rounded-[var(--mp-radius-sm)] border border-border bg-surface px-2.5 py-2 font-mono text-xs text-ink">
                {createdKey.rawKey}
              </code>
              <p className="text-[11px] text-ink-secondary">
                Save this secret key now — for security, it will not be displayed again.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-semibold text-ink">Existing Keys</div>
            {keysQuery.isLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : keys.length === 0 ? (
              <div className="rounded-[var(--mp-radius-md)] border border-border-subtle bg-subtle/40 px-4 py-5 text-center text-xs text-ink-muted">
                No API keys issued yet for this service.
              </div>
            ) : (
              <div className="max-h-60 divide-y divide-border-subtle overflow-y-auto rounded-[var(--mp-radius-md)] border border-border">
                {keys.map((key) => (
                  <div
                    key={key.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold text-ink">{key.name}</span>
                        <Badge variant={key.isActive ? 'green' : 'neutral'}>
                          {key.isActive ? 'Active' : 'Revoked'}
                        </Badge>
                      </div>
                      <div className="font-mono text-[11px] text-ink-muted">
                        {key.keyPrefix}•••••••• · Created{' '}
                        {new Date(key.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    {key.isActive && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        className="text-brand-red hover:bg-brand-red/10 hover:text-brand-red shrink-0"
                        onClick={() => setKeyToRevoke(key)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Revoke
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(keyToRevoke)}
        onOpenChange={(open) => {
          if (!open) {
            setKeyToRevoke(null);
          }
        }}
        title="Revoke ingestion API key?"
        description={
          keyToRevoke
            ? `Services sending telemetry with "${keyToRevoke.name}" (${keyToRevoke.keyPrefix}...) will immediately be rejected.`
            : ''
        }
        confirmLabel="Revoke key"
        destructive
        isLoading={revokeKeyMutation.isPending}
        onConfirm={handleConfirmRevoke}
      />
    </>
  );
}
