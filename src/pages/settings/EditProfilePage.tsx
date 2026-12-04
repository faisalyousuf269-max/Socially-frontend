import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Loader2, Save, UserRound } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { FormAlert } from '@/components/ui/FormAlert';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import { SettingCard } from '@/components/settings/SettingCard';
import { profileSchema, type ProfileValues } from '@/schemas/forms.schema';
import { usersService } from '@/services/users.service';
import { uploadsService } from '@/services/uploads.service';
import { useAuthStore } from '@/store/auth.store';
import { toastError, toastSuccess } from '@/store/toast.store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import { appConfig } from '@/config/env';
import { formatBytes } from '@/utils/format';
import type { UserProfile } from '@/types/user';

export default function EditProfilePage() {
  useDocumentTitle('Edit profile');
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadingRef = useRef(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      username: '',
      bio: '',
      website: '',
    },
  });

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setLoadError(null);

    usersService
      .getProfile(user.username)
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setAvatarUrl(result.avatarUrl);
        reset({
          name: result.name,
          username: result.username,
          bio: result.bio ?? '',
          website: result.website ?? '',
        });
      })
      .catch((error) => {
        if (active) setLoadError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, reset, reloadKey]);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || uploadingRef.current) return;

    setUploadError(null);

    if (!appConfig.acceptedImageTypes.includes(file.type)) {
      setUploadError('Choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > appConfig.maxAvatarBytes) {
      setUploadError(
        `Choose an image smaller than ${formatBytes(appConfig.maxAvatarBytes)}. That file is ${formatBytes(file.size)}.`,
      );
      return;
    }

    uploadingRef.current = true;
    setUploading(true);
    setUploadProgress(0);
    try {
      const asset = await uploadsService.uploadAvatar(file, {
        onProgress: setUploadProgress,
      });
      setAvatarUrl(asset.url);
      toastSuccess('Profile photo uploaded', 'Save your profile to apply the new photo.');
    } catch (error) {
      setUploadError(getErrorMessage(error));
      toastError('Could not upload photo', getErrorMessage(error));
    } finally {
      uploadingRef.current = false;
      setUploading(false);
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      const updated = await usersService.updateProfile({
        name: values.name,
        username: values.username,
        bio: values.bio,
        website: values.website,
        avatarUrl,
      });
      setProfile(updated);
      setAvatarUrl(updated.avatarUrl);
      if (user) {
        setUser({
          ...user,
          name: updated.name,
          username: updated.username,
          avatarUrl: updated.avatarUrl,
          bio: updated.bio,
          isPrivate: updated.isPrivate,
        });
      }
      toastSuccess('Profile updated', 'Your changes are live.');
      navigate(`/profile/${updated.username}`);
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  });

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-52 w-full rounded-3xl" />
        <Skeleton className="h-72 w-full rounded-3xl" />
      </div>
    );
  }

  if (loadError || !profile) {
    return (
      <ErrorState
        title="Profile unavailable"
        message={loadError ?? 'Could not load your profile.'}
        onRetry={() => setReloadKey((current) => current + 1)}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {serverError && <FormAlert title="Could not save profile">{serverError}</FormAlert>}

      <SettingCard
        title="Profile photo"
        description="A clear photo helps people recognise you. JPG, PNG or WebP."
        icon={<Camera className="h-4 w-4" />}
      >
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="relative">
            <Avatar src={avatarUrl} name={profile.name} size="xl" ring />
            {uploading && (
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white">
                <Loader2 className="h-5 w-5 animate-spin" />
              </span>
            )}
          </div>
          <div className="flex-1 text-center sm:text-left">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              loading={uploading}
              leftIcon={!uploading ? <Camera className="h-3.5 w-3.5" /> : undefined}
            >
              {uploading ? `Uploading ${uploadProgress}%` : 'Change photo'}
            </Button>
            <p className="mt-2 text-[11px] text-muted">
              {formatBytes(appConfig.maxAvatarBytes)} maximum.
            </p>
            {uploadError && <p className="mt-1 text-[11px] font-medium text-danger">{uploadError}</p>}
            <input
              ref={fileInputRef}
              type="file"
              accept={appConfig.acceptedImageTypes.join(',')}
              onChange={handleAvatarChange}
              disabled={uploading}
              className="sr-only"
              aria-label="Choose profile photo"
            />
          </div>
        </div>
      </SettingCard>

      <SettingCard
        title="Public profile"
        description="This information is visible on your profile."
        icon={<UserRound className="h-4 w-4" />}
        footer={
          <div className="flex justify-end">
            <Button type="submit" loading={isSubmitting} leftIcon={<Save className="h-4 w-4" />}>
              Save changes
            </Button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            {...register('name')}
            label="Name"
            autoComplete="name"
            placeholder="Your name"
            error={errors.name?.message}
          />
          <Input
            {...register('username')}
            label="Username"
            autoComplete="username"
            placeholder="your.username"
            hint="Changing this updates your profile URL."
            error={errors.username?.message}
          />
        </div>
        <div className="mt-4">
          <Textarea
            {...register('bio')}
            label="Bio"
            placeholder="Tell people a little about yourself."
            rows={4}
            counter="160 characters max"
            error={errors.bio?.message}
          />
        </div>
        <div className="mt-4">
          <Input
            {...register('website')}
            label="Website"
            type="url"
            placeholder="https://yourwebsite.com"
            hint="Use your full web address so the link opens correctly."
            error={errors.website?.message}
          />
        </div>
      </SettingCard>
    </form>
  );
}
