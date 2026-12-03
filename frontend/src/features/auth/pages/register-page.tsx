import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Building2, Lock, Mail, User } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  TracePulseLogo,
} from '@/components';
import { normalizeApiError } from '@/lib/api/error-handler';
import { useRegisterMutation } from '../hooks/use-auth';
import { registerSchema, type RegisterFormValues } from '../schemas/auth.schema';

export function RegisterPage() {
  const navigate = useNavigate();
  const registerMutation = useRegisterMutation();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      organizationName: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await registerMutation.mutateAsync({
        name: values.name,
        email: values.email,
        password: values.password,
        organizationName: values.organizationName || undefined,
      });
      void navigate('/overview', { replace: true });
    } catch {
      // Handled via registerMutation.error
    }
  };

  const apiError = registerMutation.error ? normalizeApiError(registerMutation.error) : null;

  return (
    <div className="min-h-screen w-full bg-canvas text-ink flex flex-col justify-center px-4 py-10 mp-dot-grid">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <TracePulseLogo />
          <Badge variant="mint">Free Workspace Setup</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Create your <span className="mp-highlight-underline">TracePulse</span> account
          </h1>
          <p className="text-sm text-ink-secondary">
            Provision an organization workspace to ingest telemetry, monitor services, and triage incidents.
          </p>
        </div>

        <Card className="shadow-[var(--mp-shadow-md)]">
          <CardHeader>
            <div>
              <CardTitle>Get started</CardTitle>
              <CardDescription>
                Set up your workspace to monitor applications and run AI root-cause investigations.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {apiError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[var(--mp-radius-sm)] border border-brand-red-border bg-brand-red-soft/50 px-3 py-2.5 text-xs text-brand-red"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{apiError.message}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="register-name" className="text-xs font-semibold text-ink">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Rivera"
                    className="pl-9"
                    aria-invalid={Boolean(errors.name)}
                    {...register('name')}
                  />
                </div>
                {errors.name && <p className="text-xs text-brand-red">{errors.name.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-email" className="text-xs font-semibold text-ink">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@company.com"
                    className="pl-9"
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />
                </div>
                {errors.email && <p className="text-xs text-brand-red">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-org" className="text-xs font-semibold text-ink">
                  Workspace name <span className="text-ink-muted font-normal">(optional)</span>
                </label>
                <div className="relative">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="register-org"
                    type="text"
                    placeholder="Acme Platform Ops"
                    className="pl-9"
                    aria-invalid={Boolean(errors.organizationName)}
                    {...register('organizationName')}
                  />
                </div>
                {errors.organizationName && (
                  <p className="text-xs text-brand-red">{errors.organizationName.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-password" className="text-xs font-semibold text-ink">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="register-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    className="pl-9"
                    aria-invalid={Boolean(errors.password)}
                    {...register('password')}
                  />
                </div>
                {errors.password && (
                  <p className="text-xs text-brand-red">{errors.password.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-confirm" className="text-xs font-semibold text-ink">
                  Confirm password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="register-confirm"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    className="pl-9"
                    aria-invalid={Boolean(errors.confirmPassword)}
                    {...register('confirmPassword')}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-brand-red">{errors.confirmPassword.message}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={registerMutation.isPending}
              >
                {registerMutation.isPending ? 'Creating workspace...' : 'Create workspace'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-5 border-t border-border-subtle pt-4 text-center text-xs text-ink-secondary">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-brand-blue hover:underline">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
