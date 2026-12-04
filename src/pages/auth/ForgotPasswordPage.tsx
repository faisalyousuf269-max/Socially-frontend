import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, AtSign, MailCheck } from 'lucide-react';
import { AuthHeader } from '@/components/auth/AuthHeader';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/schemas/auth.schema';
import { authService } from '@/services/auth.service';
import { getErrorMessage } from '@/utils/api-error';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function ForgotPasswordPage() {
  useDocumentTitle('Forgot password');
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await authService.forgotPassword(values);
      setSuccessMessage('If an account uses that email, a reset link is on its way. Check your inbox and spam folder.');
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  return (
    <div>
      <AuthHeader
        eyebrow="Account recovery"
        title="Reset your password"
        description="Enter the email linked to your account and we’ll send a secure reset link."
      />

      {successMessage ? (
        <div className="space-y-5">
          <FormAlert variant="success" title="Check your inbox">
            {successMessage}
          </FormAlert>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
        </div>
      ) : (
        <>
          {serverError && (
            <FormAlert title="Could not send reset email" className="mb-4">
              {serverError}
            </FormAlert>
          )}

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <Input
              {...register('email')}
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              icon={<AtSign className="h-4 w-4" />}
              error={errors.email?.message}
            />
            <Button type="submit" fullWidth size="lg" loading={isSubmitting} leftIcon={<MailCheck className="h-4 w-4" />}>
              Send reset link
            </Button>
          </form>

          <p className="mt-6 text-center text-[13px] text-muted">
            Remembered it?{' '}
            <Link to="/login" className="font-bold text-ink hover:text-brand">
              Back to sign in
            </Link>
          </p>
        </>
      )}
    </div>
  );
}
