import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Info, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormField } from '@/components/forms/FormField';
import { ThemeToggle } from '@/components/layout/Header';
import { useAuthStore } from '@/stores/authStore';
import { authService, DEMO_EMAIL } from '@/services/authService';
import { ApiError, getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';

const schema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { email: DEMO_EMAIL, password: '' } });

  useEffect(() => {
    document.title = 'Sign in · Commerce Admin';
  }, []);

  if (user) return <Navigate to={from} replace />;

  const onSubmit = async (values: FormValues) => {
    try {
      const session = await authService.login(values.email, values.password);
      login(session);
      toast.success(`Welcome back, ${session.firstName}`);
      navigate(from, { replace: true });
    } catch (error) {
      const field = error instanceof ApiError && (error.field === 'email' || error.field === 'password') ? error.field : 'email';
      setError(field, { message: getErrorMessage(error) });
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
            <ShoppingBag className="h-6 w-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-fg">Sign in to Commerce Admin</h1>
          <p className="mt-1 text-sm text-fg-muted">Manage orders, products and customers.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-4 p-6">
          <FormField label="Email" error={errors.email?.message} required>
            <Input type="email" autoComplete="username" {...register('email')} />
          </FormField>
          <FormField label="Password" error={errors.password?.message} required>
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Any password (demo)"
              {...register('password')}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="rounded p-1 text-fg-muted hover:text-fg"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
            />
          </FormField>
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Sign in
          </Button>
        </form>

        <div className="mt-4 flex gap-2.5 rounded-xl border border-border bg-surface-muted/60 p-3.5 text-xs text-fg-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <p>
            <span className="font-medium text-fg">Demo mode — no real authentication.</span> Sign in with any Admin or Manager
            email from the Users list (e.g. <code className="font-mono">{DEMO_EMAIL}</code>) and any password. Passwords are not checked or stored.
          </p>
        </div>
      </div>
    </div>
  );
}
