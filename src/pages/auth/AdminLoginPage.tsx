import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, AtSign, LockKeyhole, ShieldCheck } from 'lucide-react';
import { AuthHeader } from '@/components/auth/AuthHeader';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input, PasswordInput } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { adminLoginSchema, type AdminLoginValues } from '@/schemas/auth.schema';
import { useAuthStore } from '@/store/auth.store';
import { toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function AdminLoginPage() {
  useDocumentTitle('Admin sign in');
  const user = useAuthStore((state) => state.user);
  const adminLogin = useAuthStore((state) => state.adminLogin);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginValues>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { identifier: '', password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const admin = await adminLogin(values);
      toastSuccess('Admin session started', `Signed in as @${admin.username}.`);
      navigate('/admin/dashboard', { replace: true });
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  if (isAdmin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <div>
      <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-3 py-1.5">
        <ShieldCheck className="h-3.5 w-3.5 text-brand" />
        <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-deep dark:text-brand">
          Restricted access
        </span>
      </div>

      <AuthHeader
        eyebrow="Administration"
        title="Admin sign in"
        description="This console is restricted to authorized SOCIALY administrators. Regular accounts cannot access admin routes."
      />

      {serverError && (
        <FormAlert title="Admin sign in failed" className="mb-4">
          {serverError}
        </FormAlert>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          {...register('identifier')}
          label="Admin email"
          type="email"
          autoComplete="username"
          placeholder="admin@example.com"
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
        <Button type="submit" fullWidth size="lg" loading={isSubmitting}>
          Access admin console
        </Button>
      </form>

      <Link
        to="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Return to member sign in
      </Link>
    </div>
  );
}
