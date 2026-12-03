import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components';
import {
  useCreateApplicationMutation,
  useCreateProjectMutation,
} from '@/features/overview/hooks/use-overview';
import type { ApplicationSummary, ProjectSummary } from '@/lib/api/types';

const ENVIRONMENTS = ['production', 'staging', 'development', 'preview'] as const;
const LANGUAGES = [
  { value: 'unspecified', label: 'Unspecified' },
  { value: 'python', label: 'Python' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'go', label: 'Go' },
  { value: 'java', label: 'Java' },
  { value: 'rust', label: 'Rust' },
  { value: 'other', label: 'Other' },
] as const;

const registrationSchema = z.object({
  projectName: z.string().trim().optional(),
  projectId: z.string().optional(),
  name: z.string().trim().min(2, 'Application name must be at least 2 characters').max(160),
  serviceName: z.string().trim().min(1, 'Service name is required').max(160),
  environment: z.string().trim().min(1, 'Environment is required').max(64),
  language: z.string().optional(),
});

function toServiceSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface RegisterApplicationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectSummary[];
  onRegistered?: (application: ApplicationSummary) => void;
}

export function RegisterApplicationDialog({
  open,
  onOpenChange,
  projects,
  onRegistered,
}: RegisterApplicationDialogProps) {
  const createProjectMutation = useCreateProjectMutation();
  const createApplicationMutation = useCreateApplicationMutation();

  const [projectModeOverride, setProjectModeOverride] = useState<'existing' | 'new' | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [name, setName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [serviceEdited, setServiceEdited] = useState(false);
  const [environment, setEnvironment] = useState<string>('production');
  const [language, setLanguage] = useState<string>('unspecified');
  const [fieldError, setFieldError] = useState<string | null>(null);

  const isCreatingProjectMode =
    projects.length === 0 || projectModeOverride === 'new';
  const resolvedProjectId = selectedProjectId || projects[0]?.id || '';
  const isSubmitting =
    createProjectMutation.isPending || createApplicationMutation.isPending;

  const resetForm = () => {
    setProjectModeOverride(null);
    setSelectedProjectId('');
    setNewProjectName('');
    setName('');
    setServiceName('');
    setServiceEdited(false);
    setEnvironment('production');
    setLanguage('unspecified');
    setFieldError(null);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      resetForm();
    }
    onOpenChange(nextOpen);
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!serviceEdited) {
      setServiceName(toServiceSlug(value));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFieldError(null);

    const parsed = registrationSchema.safeParse({
      projectName: isCreatingProjectMode ? newProjectName : undefined,
      projectId: isCreatingProjectMode ? undefined : resolvedProjectId,
      name,
      serviceName,
      environment,
      language: language === 'unspecified' ? undefined : language,
    });

    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? 'Please check the form inputs.');
      return;
    }

    let projectId = resolvedProjectId;
    if (isCreatingProjectMode) {
      const trimmedProject = newProjectName.trim();
      if (trimmedProject.length < 2) {
        setFieldError('Project name must be at least 2 characters.');
        return;
      }
      const createdProject = await createProjectMutation.mutateAsync({
        name: trimmedProject,
      });
      projectId = createdProject.id;
    } else if (!projectId) {
      setFieldError('Select a project or create a new one.');
      return;
    }

    const createdApp = await createApplicationMutation.mutateAsync({
      projectId,
      name: parsed.data.name,
      serviceName: parsed.data.serviceName,
      environment: parsed.data.environment,
      language: parsed.data.language,
    });

    resetForm();
    onOpenChange(false);
    onRegistered?.(createdApp);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Register Service</DialogTitle>
          <DialogDescription>
            Group your service under a project so you can issue OpenTelemetry ingestion API keys.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={isCreatingProjectMode ? 'register-project-name' : 'register-project-select'}
                className="text-xs font-semibold text-ink"
              >
                Project
              </label>
              {projects.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setProjectModeOverride(isCreatingProjectMode ? 'existing' : 'new')
                  }
                  className="text-xs font-medium text-brand-blue hover:underline cursor-pointer"
                >
                  {isCreatingProjectMode ? 'Choose existing project' : '+ New project'}
                </button>
              )}
            </div>

            {isCreatingProjectMode ? (
              <Input
                id="register-project-name"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="e.g. Core Platform"
                disabled={isSubmitting}
              />
            ) : (
              <Select
                value={resolvedProjectId}
                onValueChange={setSelectedProjectId}
                disabled={isSubmitting}
              >
                <SelectTrigger id="register-project-select">
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="register-app-name" className="text-xs font-semibold text-ink">
                Application Name
              </label>
              <Input
                id="register-app-name"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Checkout API"
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-service-name" className="text-xs font-semibold text-ink">
                Service Name
              </label>
              <Input
                id="register-service-name"
                value={serviceName}
                onChange={(e) => {
                  setServiceEdited(true);
                  setServiceName(e.target.value);
                }}
                placeholder="e.g. checkout-api"
                className="font-mono text-xs"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="register-environment" className="text-xs font-semibold text-ink">
                Environment
              </label>
              <Select value={environment} onValueChange={setEnvironment} disabled={isSubmitting}>
                <SelectTrigger id="register-environment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ENVIRONMENTS.map((env) => (
                    <SelectItem key={env} value={env}>
                      {env}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-language" className="text-xs font-semibold text-ink">
                Language / Runtime
              </label>
              <Select value={language} onValueChange={setLanguage} disabled={isSubmitting}>
                <SelectTrigger id="register-language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map((lang) => (
                    <SelectItem key={lang.value} value={lang.value}>
                      {lang.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {fieldError && (
            <p role="alert" className="text-xs font-medium text-brand-red">
              {fieldError}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Registering...' : 'Register Service'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
