import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Mail, RefreshCw, Save, Settings2, ShieldCheck, Upload, Wrench } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import { Switch } from '@/components/ui/Switch';
import { SettingCard } from '@/components/settings/SettingCard';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { adminSettingsSchema, type AdminSettingsValues } from '@/schemas/admin.schema';
import { adminService } from '@/services/admin.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';

type LoadStatus = 'loading' | 'ready' | 'missing' | 'error';

export default function AdminSettingsPage() {
  useDocumentTitle('Admin settings');
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<AdminSettingsValues>({
    resolver: zodResolver(adminSettingsSchema),
    defaultValues: {
      siteName: '',
      supportEmail: '',
      registrationOpen: true,
      maintenanceMode: false,
      maxUploadSizeMb: 10,
      autoModeration: false,
    },
  });

  const registrationOpen = watch('registrationOpen');
  const maintenanceMode = watch('maintenanceMode');
  const autoModeration = watch('autoModeration');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setLoadError(null);

    adminService
      .getSettings()
      .then((result) => {
        if (!active) return;
        reset(result);
        setStatus('ready');
      })
      .catch((caught) => {
        if (!active) return;
        const statusCode = normalizeApiError(caught).status;
        setStatus(statusCode === 404 || statusCode === 501 ? 'missing' : 'error');
        setLoadError(getErrorMessage(caught));
      });

    return () => {
      active = false;
    };
  }, [reloadKey, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const updated = await adminService.updateSettings(values);
      reset(updated);
      toastSuccess('Platform settings saved', 'Your changes have been applied.');
    } catch (error) {
      setServerError(getErrorMessage(error));
      toastError('Could not save settings', getErrorMessage(error));
    }
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Platform settings"
        description="Control registration, maintenance mode, uploads and automated moderation."
        actions={
          <Button
            variant="outline"
            size="sm"
            loading={status === 'loading'}
            onClick={() => setReloadKey((current) => current + 1)}
            leftIcon={status !== 'loading' ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
          >
            Refresh
          </Button>
        }
      />

      {status === 'loading' ? (
        <div className="space-y-4">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      ) : status === 'missing' ? (
        <UnavailableNotice
          description="Platform configuration options will appear here as soon as they are ready."
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : status === 'error' ? (
        <ErrorState
          title="Could not load platform settings"
          message={loadError ?? 'We could not load settings just now.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {serverError && <FormAlert title="Could not save platform settings">{serverError}</FormAlert>}

          <SettingCard
            title="Site details"
            description="Public identity and support contact for the platform."
            icon={<Settings2 className="h-4 w-4" />}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                {...register('siteName')}
                label="Site name"
                placeholder="SOCIALY"
                error={errors.siteName?.message}
              />
              <Input
                {...register('supportEmail')}
                label="Support email"
                type="email"
                placeholder="support@example.com"
                icon={<Mail className="h-4 w-4" />}
                error={errors.supportEmail?.message}
              />
            </div>
            <div className="mt-4 max-w-xs">
              <Input
                {...register('maxUploadSizeMb')}
                label="Maximum upload size (MB)"
                type="number"
                min={1}
                max={100}
                icon={<Upload className="h-4 w-4" />}
                error={errors.maxUploadSizeMb?.message}
              />
            </div>
          </SettingCard>

          <SettingCard
            title="Access and maintenance"
            description="Control whether new members can join and whether the platform is publicly available."
            icon={<Wrench className="h-4 w-4" />}
          >
            <div className="divide-y divide-line">
              <Switch
                checked={registrationOpen}
                onChange={(checked) =>
                  setValue('registrationOpen', checked, { shouldValidate: true, shouldDirty: true })
                }
                label="Registration open"
                description="Allow new people to create SOCIALY accounts."
              />
              <Switch
                checked={maintenanceMode}
                onChange={(checked) =>
                  setValue('maintenanceMode', checked, { shouldValidate: true, shouldDirty: true })
                }
                label="Maintenance mode"
                description="Temporarily restrict member access while work is carried out."
              />
            </div>
            {maintenanceMode && (
              <div className="mt-4 rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3 text-[11px] leading-relaxed text-danger">
                Maintenance mode is enabled. Members will be unable to use the platform until it is turned off.
              </div>
            )}
          </SettingCard>

          <SettingCard
            title="Moderation"
            description="Automated tools that support the admin team."
            icon={<ShieldCheck className="h-4 w-4" />}
            footer={
              <div className="flex justify-end">
                <Button type="submit" loading={isSubmitting} leftIcon={<Save className="h-4 w-4" />}>
                  Save platform settings
                </Button>
              </div>
            }
          >
            <Switch
              checked={autoModeration}
              onChange={(checked) =>
                setValue('autoModeration', checked, { shouldValidate: true, shouldDirty: true })
              }
              label="Automated moderation"
              description="Automatically flag potentially abusive content before human review."
            />
          </SettingCard>
        </form>
      )}
    </div>
  );
}
