import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Lock, Mail } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
import { useLoginMutation } from '../hooks/use-auth';
import { loginSchema, type LoginFormValues } from '../schemas/auth.schema';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLoginMutation();

  const redirectTo =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/overview';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await loginMutation.mutateAsync(values);
      void navigate(redirectTo, { replace: true });
    } catch {
      // Handled via loginMutation.error
    }
  };

  const apiError = loginMutation.error ? normalizeApiError(loginMutation.error) : null;

  return (
    <div className="min-h-screen w-full bg-canvas text-ink flex flex-col justify-center px-4 py-10 mp-dot-grid">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2.5">
          <TracePulseLogo />
          <Badge variant="mint">AI Application Observability</Badge>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            Sign in to your <span className="mp-highlight-underline">workspace</span>
          </h1>
          <p className="text-sm text-ink-secondary">
            Monitor logs, metrics, distributed traces, and investigate production incidents with AI.
          </p>
        </div>

        <Card className="shadow-[var(--mp-shadow-md)]">
          <CardHeader>
            <div>
              <CardTitle>Welcome back</CardTitle>
              <CardDescription>
                Authenticate with your TracePulse account credentials.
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
                <label htmlFor="login-email" className="text-xs font-semibold text-ink">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    className="pl-9"
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />
                </div>
                {errors.email && <p className="text-xs text-brand-red">{errors.email.message}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="text-xs font-semibold text-ink">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    className="pl-9"
                    aria-invalid={Boolean(errors.password)}
                    {...register('password')}
                  />
                </div>
                {errors.password && (
                  <p className="text-xs text-brand-red">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full"
                disabled={loginMutation.isPending}
              >
                {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-5 border-t border-border-subtle pt-4 text-center text-xs text-ink-secondary">
              Don&apos;t have an account yet?{' '}
              <Link to="/register" className="font-semibold text-brand-blue hover:underline">
                Create a workspace
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
