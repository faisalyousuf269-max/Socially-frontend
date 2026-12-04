import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AtSign, LockKeyhole, ShieldCheck } from 'lucide-react';
import { AuthHeader } from '@/components/auth/AuthHeader';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input, PasswordInput } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { loginSchema, type LoginValues } from '@/schemas/auth.schema';
import { useAuthStore } from '@/store/auth.store';
import { toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function LoginPage() {
  const location = useLocation();
  const locationState = location.state as { from?: string; addAccount?: boolean } | null;
  const isAddMode = location.pathname.startsWith('/accounts') || Boolean(locationState?.addAccount);
  useDocumentTitle(isAddMode ? 'Log into another account' : 'Sign in');
  const login = useAuthStore((state) => state.login);
  const openSwitcher = useAuthStore((state) => state.openSwitcher);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const from = locationState?.from ?? '/home';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const user = await login(values);
      if (isAddMode) {
        toastSuccess('Account added', `@${user.username} is now connected.`);
        navigate('/home', { replace: true });
        openSwitcher();
      } else {
        toastSuccess('Welcome back', `Signed in as @${user.username}.`);
        navigate(from, { replace: true });
      }
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <div>
      <AuthHeader
        eyebrow={isAddMode ? 'Add another account' : 'Welcome back'}
        title={isAddMode ? 'Log into an account' : 'Sign in to SOCIALY'}
        description={
          isAddMode
            ? 'Connect another SOCIALY account. It stays saved on this device for quick switching.'
            : 'Your feed, your people and your saved moments are waiting.'
        }
      />

      {serverError && (
        <FormAlert title="Could not sign in" className="mb-4">
          {serverError}
        </FormAlert>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          {...register('identifier')}
          label="Email or username"
          autoComplete="username"
          placeholder="you@example.com"
          icon={<AtSign className="h-4 w-4" />}
          error={errors.identifier?.message}
        />
        <PasswordInput
          {...register('password')}
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          icon={<LockKeyhole className="h-4 w-4" />}
          error={errors.password?.message}
        />

        <div className="flex justify-end">
          <Link
            to={isAddMode ? '/accounts/forgot-password' : '/forgot-password'}
            state={locationState ?? undefined}
            className="text-[12px] font-semibold text-brand hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          {isAddMode ? 'Add account' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        New to SOCIALY?{' '}
        <Link
          to={isAddMode ? '/accounts/register' : '/register'}
          state={locationState ?? undefined}
          className="font-bold text-ink hover:text-brand"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-7 flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface/60 px-3 py-2.5 text-[10px] font-semibold text-muted">
        <ShieldCheck className="h-3.5 w-3.5 text-success" />
        Your session is protected with secure sign-in.
      </div>
    </div>
  );
}
