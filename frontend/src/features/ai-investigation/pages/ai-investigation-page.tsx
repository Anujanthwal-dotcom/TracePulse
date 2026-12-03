import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Plus,
  RefreshCw,
  RotateCcw,
  Table2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components';
import { useAuth } from '@/features/auth/hooks/use-auth';
import {
  useApplicationsList,
  useServicesList,
} from '@/features/overview/hooks/use-overview';
import { normalizeApiError } from '@/lib/api/error-handler';
import type { AiInvestigationRequest } from '@/lib/api/types';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui-store';
import {
  useInvestigationHistory,
  useInvestigationStatus,
  useSubmitInvestigationMutation,
} from '../hooks/use-ai-investigation';

const SUGGESTED_QUESTIONS = [
  'Why did my API latency increase?',
  'Which service is producing the most errors?',
  'Explain the most recent production incident.',
  'What happened before the error rate increased?',
];

const investigationSchema = z.object({
  question: z
    .string()
    .trim()
    .min(5, 'Ask an investigation question of at least 5 characters')
    .max(2000, 'Question cannot exceed 2000 characters'),
});

type InvestigationFormValues = z.infer<typeof investigationSchema>;

export function AiInvestigationPage() {
  const { user, activeOrganizationId } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const threadParam = searchParams.get('thread');
  const serviceParam = searchParams.get('service');
  const newQueryNonce = useUiStore((state) => state.newQueryNonce);

  const submitMutation = useSubmitInvestigationMutation();
  const historyQuery = useInvestigationHistory(activeOrganizationId);
  const appsQuery = useApplicationsList();
  const servicesQuery = useServicesList();

  const [localRequests, setLocalRequests] = useState<AiInvestigationRequest[]>([]);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(threadParam);
  const [selectedService, setSelectedService] = useState<string>(serviceParam ?? '');
  const [serviceError, setServiceError] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const lastNonceRef = useRef(newQueryNonce);
  const activeStatusQuery = useInvestigationStatus(activeRequestId);

  const serviceOptions = useMemo(() => {
    const byServiceName = new Map<string, string>();
    for (const app of appsQuery.data ?? []) {
      if (!byServiceName.has(app.serviceName)) {
        byServiceName.set(
          app.serviceName,
          app.name === app.serviceName ? app.serviceName : `${app.name} (${app.serviceName})`,
        );
      }
    }
    for (const svc of servicesQuery.data ?? []) {
      if (!byServiceName.has(svc.serviceName)) {
        byServiceName.set(svc.serviceName, svc.serviceName);
      }
    }
    return Array.from(byServiceName.entries())
      .map(([value, label]) => ({ value, label }))
      .sort((a, b) => a.value.localeCompare(b.value));
  }, [appsQuery.data, servicesQuery.data]);

  useEffect(() => {
    setSelectedRequestId(threadParam);
    if (threadParam) {
      setActiveRequestId(threadParam);
    }
  }, [threadParam]);

  useEffect(() => {
    if (newQueryNonce !== lastNonceRef.current) {
      lastNonceRef.current = newQueryNonce;
      setSelectedRequestId(null);
      setActiveRequestId(null);
      setSelectedService('');
      setServiceError(null);
    }
  }, [newQueryNonce]);

  const mergedHistory = (() => {
    const byId = new Map<string, AiInvestigationRequest>();
    const persisted = historyQuery.data?.data ?? [];
    for (const item of [...persisted].reverse()) {
      byId.set(item.id, item);
    }
    for (const item of localRequests) {
      byId.set(item.id, item);
    }
    if (activeStatusQuery.data) {
      byId.set(activeStatusQuery.data.id, activeStatusQuery.data);
    }
    return Array.from(byId.values());
  })();

  const displayedMessages = selectedRequestId
    ? mergedHistory.filter((item) => item.id === selectedRequestId)
    : [];

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors },
  } = useForm<InvestigationFormValues>({
    resolver: zodResolver(investigationSchema),
    defaultValues: { question: '' },
  });

  const questionValue = watch('question');

  useEffect(() => {
    if (displayedMessages.length > 0 && threadEndRef.current?.scrollIntoView) {
      threadEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [displayedMessages.length]);

  const submitQuestion = async (question: string) => {
    const targetService = selectedService.trim();
    if (!targetService) {
      setServiceError('Select a service to investigate first.');
      return;
    }
    setServiceError(null);
    try {
      const response = await submitMutation.mutateAsync({
        question,
        serviceName: targetService,
        organizationId: activeOrganizationId ?? undefined,
      });
      setLocalRequests((prev) => [...prev, response.request]);
      setActiveRequestId(response.request.id);
      setSelectedRequestId(response.request.id);
      setSearchParams({ thread: response.request.id }, { replace: true });
      reset();
    } catch {
      // Handled via submitMutation.error
    }
  };

  const handleStartNewQuery = () => {
    setSelectedRequestId(null);
    setActiveRequestId(null);
    setSelectedService('');
    setServiceError(null);
    setSearchParams({}, { replace: true });
  };

  const onSubmit = (values: InvestigationFormValues) => submitQuestion(values.question);

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!selectedService.trim()) {
        setServiceError('Select a service to investigate first.');
        return;
      }
      void handleSubmit(onSubmit)();
    }
  };

  const submitError = submitMutation.error ? normalizeApiError(submitMutation.error) : null;
  const userInitials = (user?.name ?? 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const activeThread = displayedMessages[0];

  return (
    <div className="flex flex-1 flex-col min-h-[calc(100vh-3rem)] md:min-h-screen">
      {displayedMessages.length === 0 ? (
        <div className="mx-auto flex w-full max-w-[680px] flex-1 flex-col items-center justify-center px-4 py-12">
          <div className="w-full space-y-7">
            <h1 className="text-center text-2xl sm:text-[30px] font-medium tracking-tight text-ink">
              What incident would you like to investigate?
            </h1>

            <PromptComposer
              register={register}
              handleSubmit={handleSubmit}
              onSubmit={onSubmit}
              onKeyDown={handleComposerKeyDown}
              error={serviceError ?? errors.question?.message ?? submitError?.message}
              isPending={submitMutation.isPending}
              charCount={questionValue.length}
              serviceOptions={serviceOptions}
              selectedService={selectedService}
              onSelectService={(value) => {
                setSelectedService(value);
                setServiceError(null);
              }}
            />

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setValue('question', q, { shouldValidate: true })}
                  className="rounded-full border border-border-subtle bg-surface/60 px-3 py-1.5 text-xs text-ink-secondary transition-colors hover:border-border-strong hover:bg-surface hover:text-ink cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6">
            <span className="truncate text-xs font-medium text-ink-muted">
              {activeThread?.question}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleStartNewQuery}
              className="shrink-0 text-ink-secondary hover:text-ink"
            >
              <Plus className="h-3.5 w-3.5" />
              New investigation
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            <div className="mx-auto w-full max-w-3xl space-y-6">
              {displayedMessages.map((item) => (
                <InvestigationTurn
                  key={item.id}
                  item={item}
                  userInitials={userInitials}
                  onPollNow={() => setActiveRequestId(item.id)}
                  onRetrySubmit={() => void submitQuestion(item.question)}
                />
              ))}
              <div ref={threadEndRef} />
            </div>
          </div>

          <div className="px-4 pb-5 pt-2 sm:px-6">
            <div className="mx-auto w-full max-w-3xl">
              <PromptComposer
                compact
                register={register}
                handleSubmit={handleSubmit}
                onSubmit={onSubmit}
                onKeyDown={handleComposerKeyDown}
                error={serviceError ?? errors.question?.message ?? submitError?.message}
                isPending={submitMutation.isPending}
                charCount={questionValue.length}
                serviceOptions={serviceOptions}
                selectedService={selectedService}
                onSelectService={(value) => {
                  setSelectedService(value);
                  setServiceError(null);
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PromptComposer({
  compact = false,
  register,
  handleSubmit,
  onSubmit,
  onKeyDown,
  error,
  isPending,
  charCount,
  serviceOptions,
  selectedService,
  onSelectService,
}: {
  compact?: boolean;
  register: ReturnType<typeof useForm<InvestigationFormValues>>['register'];
  handleSubmit: ReturnType<typeof useForm<InvestigationFormValues>>['handleSubmit'];
  onSubmit: (values: InvestigationFormValues) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  error?: string;
  isPending: boolean;
  charCount: number;
  serviceOptions: Array<{ value: string; label: string }>;
  selectedService: string;
  onSelectService: (value: string) => void;
}) {
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-2">
      <div
        className={cn(
          'rounded-2xl border border-border bg-surface transition-all focus-within:border-border-strong',
          compact
            ? 'px-3.5 py-2.5 shadow-[var(--mp-shadow-sm)]'
            : 'px-4 py-3.5 shadow-[var(--mp-shadow-md)]',
        )}
      >
        <textarea
          rows={compact ? 2 : 3}
          placeholder="Ask about latency spikes, error bursts, failing traces, or incident root causes..."
          aria-label="Investigation question"
          onKeyDown={onKeyDown}
          className="w-full resize-none bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none leading-relaxed"
          {...register('question')}
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-64">
            <Select
              value={selectedService}
              onValueChange={onSelectService}
              disabled={isPending || serviceOptions.length === 0}
            >
              <SelectTrigger
                aria-label="Target service"
                className="h-8 text-xs bg-subtle/60 border-border-subtle"
              >
                <SelectValue
                  placeholder={
                    serviceOptions.length === 0
                      ? 'No services registered'
                      : 'Select a service...'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {serviceOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            {charCount > 0 && (
              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                {charCount}/2000
              </span>
            )}
            <button
              type="submit"
              disabled={isPending || !selectedService}
              aria-label="Start Investigation"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-orange text-white transition-colors hover:bg-brand-orange-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowUp className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 px-2 text-xs text-brand-red">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </form>
  );
}

function InvestigationTurn({
  item,
  userInitials,
  onPollNow,
  onRetrySubmit,
}: {
  item: AiInvestigationRequest;
  userInitials: string;
  onPollNow: () => void;
  onRetrySubmit: () => void;
}) {
  const [artifactExpanded, setArtifactExpanded] = useState(true);
  const [copied, setCopied] = useState(false);
  const isPending = item.status === 'PENDING' || item.status === 'PROCESSING';

  const handleCopy = async () => {
    if (!item.answerSummary || !navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(item.answerSummary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-end gap-2.5">
        <div className="max-w-[85%] rounded-2xl bg-subtle px-4 py-2.5 text-sm text-ink">
          {item.question}
        </div>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-[11px] font-semibold text-ink">
          {userInitials}
        </span>
      </div>

      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-orange-soft text-brand-orange"
        >
          <WavingDots active={isPending} />
        </span>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink">TracePulse AI</span>
              {item.status === 'SUCCEEDED' ? (
                <Badge variant="green">
                  <CheckCircle2 className="h-3 w-3" />
                  Completed
                </Badge>
              ) : item.status === 'FAILED' ? (
                <Badge variant="red">
                  <AlertCircle className="h-3 w-3" />
                  Failed
                </Badge>
              ) : (
                <Badge variant="purple" pulse>
                  <Clock className="h-3 w-3" />
                  {item.status}
                </Badge>
              )}
            </div>
            <span className="font-mono text-[11px] text-ink-muted">
              {new Date(item.createdAt).toLocaleTimeString()}
            </span>
          </div>

          {isPending && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-xs text-ink-secondary">
              <span className="inline-flex items-center gap-2.5">
                <WavingDots active />
                <span>
                  {item.status === 'PROCESSING'
                    ? 'Correlating error logs, traces, and service telemetry...'
                    : 'Queuing investigation task in Python worker...'}
                </span>
              </span>
              <Button type="button" variant="ghost" size="xs" onClick={onPollNow}>
                <RefreshCw className="h-3 w-3" />
                Check
              </Button>
            </div>
          )}

          {item.status === 'SUCCEEDED' && (
            <div className="space-y-3">
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {item.answerSummary || 'Investigation completed without a written summary.'}
              </div>

              {(item.resultData?.rows.length || item.evidenceSummary) && (
                <div className="overflow-hidden rounded-xl border border-border bg-surface">
                  <button
                    type="button"
                    onClick={() => setArtifactExpanded((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 border-b border-border-subtle bg-subtle/40 px-3.5 py-2 text-left text-xs font-medium text-ink hover:bg-subtle/70 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      {artifactExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
                      )}
                      <Table2 className="h-3.5 w-3.5 text-brand-orange" />
                      <span>Telemetry Evidence</span>
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {item.resultData ? `${item.resultData.rowCount} service(s)` : 'Summary'}
                    </span>
                  </button>

                  {artifactExpanded && (
                    <div className="space-y-2.5 p-3">
                      {item.evidenceSummary && (
                        <div className="rounded-lg bg-subtle/50 px-2.5 py-1.5 text-xs text-ink-secondary">
                          {item.evidenceSummary}
                        </div>
                      )}

                      {item.resultData && item.resultData.rows.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-border-subtle">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-subtle/50 text-[11px] font-semibold text-ink-muted">
                              <tr>
                                {item.resultData.columns.map((col) => (
                                  <th key={col} className="whitespace-nowrap px-2.5 py-1.5 font-mono">
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border-subtle">
                              {item.resultData.rows.map((row, idx) => (
                                <tr key={idx} className="hover:bg-subtle/30">
                                  {item.resultData!.columns.map((col) => (
                                    <td
                                      key={col}
                                      className="max-w-[240px] truncate px-2.5 py-1.5 text-ink-secondary"
                                    >
                                      {row[col] === null || row[col] === undefined
                                        ? '—'
                                        : String(row[col])}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-ink-muted">
                <Button type="button" variant="ghost" size="xs" onClick={() => void handleCopy()}>
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-brand-green" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </Button>
                <Button type="button" variant="ghost" size="xs" onClick={onRetrySubmit}>
                  <RotateCcw className="h-3 w-3" />
                  Re-run
                </Button>
              </div>
            </div>
          )}

          {item.status === 'FAILED' && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-brand-red-border bg-brand-red-soft/40 px-3.5 py-2.5 text-xs text-brand-red">
              <span>{item.errorMessage || 'Unable to complete this investigation.'}</span>
              <Button type="button" variant="outline" size="xs" onClick={onRetrySubmit}>
                Retry
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function WavingDots({ active = false }: { active?: boolean }) {
  return (
    <span className="inline-flex items-center gap-[3px]">
      {[0, 160, 320].map((delay) => (
        <span
          key={delay}
          className={cn('h-1.5 w-1.5 rounded-full bg-current', active && 'mp-wave-dot')}
          style={active ? { animationDelay: `${delay}ms` } : undefined}
        />
      ))}
    </span>
  );
}
