import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, CheckCircle2, LockKeyhole, TriangleAlert } from 'lucide-react';
import { AuthHeader } from '@/components/auth/AuthHeader';
import { FormAlert } from '@/components/ui/FormAlert';
import { PasswordInput } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { resetPasswordSchema, type ResetPasswordValues } from '@/schemas/auth.schema';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/api-error';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function ResetPasswordPage() {
  useDocumentTitle('Choose a new password');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    if (!token) return;
    setServerError(null);
    try {
      await authService.resetPassword({ token, password: values.password });
      setSuccessMessage('Your password has been updated. You can now sign in with your new password.');
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  if (!token) {
    return (
      <div>
        <AuthHeader
          eyebrow="Invalid link"
          title="This reset link is incomplete"
          description="Reset links expire and can only be used once. Request a fresh link to continue."
        />
        <FormAlert variant="error" title="This reset link is incomplete">
          Open the reset link from your email exactly as it was sent, or request a new one.
        </FormAlert>
        <div className="mt-6 flex flex-col gap-3">
          <Button fullWidth onClick={() => navigate('/forgot-password')}>
            Request a new link
          </Button>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center justify-center gap-1.5 text-[13px] font-bold text-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </button>
        </div>
      </div>
    );
  }

  if (successMessage) {
    return (
      <div>
        <AuthHeader
          eyebrow="Password updated"
          title="You’re all set"
          description="Your password has been changed. Sign in with your new credentials."
        />
        <div className="rounded-3xl border border-success/20 bg-success/5 p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
          <p className="mt-3 text-sm leading-relaxed text-ink/80">{successMessage}</p>
        </div>
        <Button fullWidth size="lg" className="mt-6" onClick={() => navigate('/login')}>
          Continue to sign in
        </Button>
      </div>
    );
  }

  return (
    <div>
      <AuthHeader
        eyebrow="Account recovery"
        title="Choose a new password"
        description="Use a strong password you haven’t used elsewhere."
      />

      {serverError && (
        <FormAlert title="Could not reset password" className="mb-4">
          {serverError}
        </FormAlert>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <PasswordInput
          {...register('password')}
          label="New password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          hint="At least 8 characters with upper, lower and numeric characters."
          icon={<LockKeyhole className="h-4 w-4" />}
          error={errors.password?.message}
        />
        <PasswordInput
          {...register('confirmPassword')}
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          icon={<LockKeyhole className="h-4 w-4" />}
          error={errors.confirmPassword?.message}
        />
        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          Update password
        </Button>
      </form>

      <div className="mt-5 flex items-start gap-2 rounded-xl border border-line bg-surface/60 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
        <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
        If you did not request this change, contact support immediately and revoke active sessions from
        Settings.
      </div>
    </div>
  );
}
