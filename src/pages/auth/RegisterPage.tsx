import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AtSign, LockKeyhole, UserRound } from 'lucide-react';
import { AuthHeader } from '@/components/auth/AuthHeader';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input, PasswordInput } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { registerSchema, type RegisterValues } from '@/schemas/auth.schema';
import { useAuthStore } from '@/store/auth.store';
import { toastInfo, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function pathForLogin(addMode: boolean): string {
  return addMode ? '/accounts/login' : '/login';
}

export default function RegisterPage() {
  const location = useLocation();
  const locationState = location.state as { addAccount?: boolean } | null;
  const isAddMode = location.pathname.startsWith('/accounts') || Boolean(locationState?.addAccount);
  useDocumentTitle(isAddMode ? 'Create another account' : 'Create account');
  const registerUser = useAuthStore((state) => state.register);
  const openSwitcher = useAuthStore((state) => state.openSwitcher);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const result = await registerUser({
        name: values.name,
        username: values.username,
        email: values.email,
        password: values.password,
      });

      if (isAddMode && result.requiresEmailVerification) {
        toastInfo('Verify your email', 'We sent a verification link to your email address.');
        const verifyPath = isAddMode ? '/accounts/verify-email' : '/verify-email';
        navigate(
          `${verifyPath}?email=${encodeURIComponent(values.email)}&sent=1${isAddMode ? '&add=1' : ''}`,
          { replace: true },
        );
        return;
      }

      if (!result.user) {
        navigate(pathForLogin(isAddMode), { replace: true });
        return;
      }

      toastSuccess(
        isAddMode ? 'Account added' : 'Account created',
        isAddMode
          ? `@${result.user.username} is now connected.`
          : `Welcome to SOCIALY, @${result.user.username}.`,
      );
      navigate('/home', { replace: true });
      if (isAddMode) openSwitcher();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <div>
      <AuthHeader
        eyebrow={isAddMode ? 'Add another account' : 'Join the community'}
        title={isAddMode ? 'Create another account' : 'Create your account'}
        description={
          isAddMode
            ? 'Register a new SOCIALY account and keep it saved on this device for quick switching.'
            : 'A thoughtful space for the photos, ideas and people that matter to you.'
        }
      />

      {serverError && (
        <FormAlert title="Could not create account" className="mb-4">
          {serverError}
        </FormAlert>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          {...register('name')}
          label="Full name"
          autoComplete="name"
          placeholder="Your name"
          icon={<UserRound className="h-4 w-4" />}
          error={errors.name?.message}
        />
        <Input
          {...register('username')}
          label="Username"
          autoComplete="username"
          placeholder="your.username"
          hint="3–30 characters. Letters, numbers, periods and underscores."
          icon={<AtSign className="h-4 w-4" />}
          error={errors.username?.message}
        />
        <Input
          {...register('email')}
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          icon={<AtSign className="h-4 w-4" />}
          error={errors.email?.message}
        />
        <PasswordInput
          {...register('password')}
          label="Password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="At least 8 characters with upper, lower and numeric characters."
          icon={<LockKeyhole className="h-4 w-4" />}
          error={errors.password?.message}
        />
        <PasswordInput
          {...register('confirmPassword')}
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          icon={<LockKeyhole className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
        />

        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          {isAddMode ? 'Add new account' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        Already have an account?{' '}
        <Link
          to={isAddMode ? '/accounts/login' : '/login'}
          state={locationState ?? undefined}
          className="font-bold text-ink hover:text-brand"
        >
          Sign in
        </Link>
      </p>

      <p className="mt-5 text-center text-[10px] leading-relaxed text-muted/80">
        By creating an account you agree to use SOCIALY responsibly and respect the people in this
        community.
      </p>
    </div>
  );
}
