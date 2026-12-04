import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AtSign, CheckCircle2, MailCheck, RefreshCw, TriangleAlert } from 'lucide-react';
import { AuthHeader } from '@/components/auth/AuthHeader';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import {
  resendVerificationSchema,
  type ResendVerificationValues,
} from '@/schemas/auth.schema';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';
import { getErrorMessage } from '@/utils/api-error';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

type VerificationStatus = 'idle' | 'verifying' | 'success' | 'error';

export default function VerifyEmailPage() {
  useDocumentTitle('Verify email');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const emailParam = searchParams.get('email') ?? '';
  const sent = searchParams.get('sent') === '1';
  const addMode = searchParams.get('add') === '1';
  const openSwitcher = useAuthStore((state) => state.openSwitcher);

  const [status, setStatus] = useState<VerificationStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const startedRef = useRef(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationValues>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: emailParam },
  });

  const verify = useCallback(async () => {
    if (!token) return;
    setStatus('verifying');
    setError(null);
    try {
      await authService.verifyEmail({ token });
      setMessage('Your email address is verified. Welcome to SOCIALY.');
      setStatus('success');
    } catch (caught) {
      setError(getErrorMessage(caught));
      setStatus('error');
    }
  }, [token]);

  useEffect(() => {
    if (!token || startedRef.current) return;
    startedRef.current = true;
    void verify();
  }, [token, verify]);

  const continueAfterVerification = () => {
    if (addMode) {
      navigate('/home', { replace: true });
      openSwitcher();
      return;
    }
    navigate('/login');
  };

  const onResend = handleSubmit(async (values) => {
    setResendError(null);
    setResendMessage(null);
    try {
      await authService.resendVerification(values);
      setResendMessage('If that email belongs to an account, a fresh verification link is on its way.');
    } catch (caught) {
      setResendError(getErrorMessage(caught));
    }
  });

  return (
    <div>
      <AuthHeader
        eyebrow="Email verification"
        title={status === 'success' ? 'Email verified' : 'Verify your email'}
        description={
          status === 'success'
            ? addMode
              ? 'Your email is confirmed. The account is ready in your account switcher.'
              : 'Your email is confirmed. You can now sign in and start using SOCIALY.'
            : 'Confirm your email address to unlock your SOCIALY account.'
        }
      />

      {status === 'verifying' && (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand/10">
            <Spinner label="Verifying email" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">Verifying your email…</p>
          <p className="mt-1 text-xs text-muted">This usually takes a moment.</p>
        </div>
      )}

      {status === 'success' && (
        <div className="rounded-3xl border border-success/20 bg-success/5 p-7 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
          <p className="mt-4 text-sm leading-relaxed text-ink/80">{message}</p>
          <Button fullWidth size="lg" className="mt-6" onClick={continueAfterVerification}>
            {addMode ? 'Return to accounts' : 'Continue to sign in'}
          </Button>
        </div>
      )}

      {status === 'error' && (
        <div className="space-y-4">
          <FormAlert title="Verification failed">{error}</FormAlert>
          <Button
            variant="outline"
            fullWidth
            onClick={() => void verify()}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Try verification again
          </Button>
        </div>
      )}

      {(status === 'idle' || status === 'error') && (
        <div className="mt-6">
          {status === 'idle' && sent && (
            <FormAlert variant="success" title="Check your inbox" className="mb-4">
              We sent a verification link to your email. Open it on this device to verify your account.
            </FormAlert>
          )}

          {status === 'idle' && !token && (
            <FormAlert variant="info" title="Verification link needed" className="mb-4">
              Open the verification link from your email. If it expired, request a new one below.
            </FormAlert>
          )}

          {resendMessage && (
            <FormAlert variant="success" className="mb-4">
              {resendMessage}
            </FormAlert>
          )}
          {resendError && (
            <FormAlert title="Could not resend verification" className="mb-4">
              {resendError}
            </FormAlert>
          )}

          <form onSubmit={onResend} className="space-y-4" noValidate>
            <Input
              {...register('email')}
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              icon={<AtSign className="h-4 w-4" />}
              error={errors.email?.message}
            />
            <Button
              type="submit"
              variant="outline"
              fullWidth
              loading={isSubmitting}
              leftIcon={<MailCheck className="h-4 w-4" />}
            >
              Resend verification email
            </Button>
          </form>
        </div>
      )}

      <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted">
        <TriangleAlert className="h-3.5 w-3.5 text-brand" />
        Verification links expire for your security.
      </div>

      <p className="mt-4 text-center text-[13px] text-muted">
        Already verified?{' '}
        <Link
          to={addMode ? '/accounts/login' : '/login'}
          className="font-bold text-ink hover:text-brand"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
