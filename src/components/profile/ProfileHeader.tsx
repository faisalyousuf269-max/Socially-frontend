import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BadgeCheck, ChevronDown, Globe2, Lock, MessageCircle, PencilLine, Settings2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FollowButton } from './FollowButton';
import { FollowListModal } from './FollowListModal';
import { useAuthStore } from '@/store/auth.store';
import { messagesService } from '@/services/messages.service';
import { usersService } from '@/services/users.service';
import { toastError } from '@/store/toast.store';
import { compactNumber } from '@/utils/format';
import { getErrorMessage } from '@/utils/api-error';
import type { FollowStatus, UserProfile } from '@/types/user';

interface ProfileHeaderProps {
  profile: UserProfile;
  onProfileChange: (profile: UserProfile) => void;
}

export function ProfileHeader({ profile, onProfileChange }: ProfileHeaderProps) {
  const currentUser = useAuthStore((state) => state.user);
  const accounts = useAuthStore((state) => state.accounts);
  const openSwitcher = useAuthStore((state) => state.openSwitcher);
  const navigate = useNavigate();
  const [listTab, setListTab] = useState<'followers' | 'following' | null>(null);
  const [messaging, setMessaging] = useState(false);
  const isSelf = currentUser?.id === profile.id;
  const canViewConnections = isSelf || profile.canViewContent;

  const handleFollowChange = async (state: { followStatus: FollowStatus; followersCount: number }) => {
    // Refetch to get authoritative access/visibility for private-profile transitions.
    try {
      const refreshed = await usersService.getProfile(profile.username);
      onProfileChange({
        ...refreshed,
        followStatus: state.followStatus,
        followersCount: state.followersCount,
        // Ensure immediate UI response even if server response lags a field.
        canViewContent:
          state.followStatus === 'following'
            ? true
            : refreshed.isPrivate && !isSelf
              ? false
              : refreshed.canViewContent,
      });
    } catch {
      onProfileChange({
        ...profile,
        followStatus: state.followStatus,
        followersCount: state.followersCount,
        canViewContent:
          state.followStatus === 'following'
            ? true
            : profile.isPrivate && !isSelf
              ? false
              : profile.canViewContent,
      });
    }
  };

  const openMessage = async () => {
    if (messaging) return;
    setMessaging(true);
    try {
      const result = await messagesService.createConversation(profile.id);
      navigate(`/messages/${result.conversation.id}`);
    } catch (error) {
      toastError('Could not open messages', getErrorMessage(error));
    } finally {
      setMessaging(false);
    }
  };

  const openList = (tab: 'followers' | 'following') => {
    if (!canViewConnections) return;
    setListTab(tab);
  };

  return (
    <>
      <section className="surface-card overflow-hidden">
        <div className="hero-sheen relative h-32 overflow-hidden bg-gradient-to-br from-brand/25 via-accent/15 to-brand/10 sm:h-44">
          <div className="absolute -left-10 top-2 h-36 w-36 rounded-full border border-white/25 bg-white/10 backdrop-blur-sm" />
          <div className="absolute right-8 top-5 h-20 w-20 rounded-[1.75rem] border border-white/20 bg-white/10 backdrop-blur-sm" />
          <div className="absolute bottom-0 right-1/3 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
        </div>
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="rounded-full border-[5px] border-white/80 bg-surface shadow-lift dark:border-white/15">
                <Avatar src={profile.avatarUrl} name={profile.name} size="xl" />
              </div>
              <div className="mb-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="min-w-0 truncate font-display text-2xl leading-none text-ink sm:text-3xl">
                    {profile.name}
                  </h1>
                  {profile.isVerified && (
                    <BadgeCheck className="h-5 w-5 shrink-0 text-accent" aria-label="Verified account" />
                  )}
                  {isSelf && (
                    <button
                      type="button"
                      onClick={openSwitcher}
                      aria-label="Switch account"
                      aria-haspopup="dialog"
                      title="Switch account"
                      className="group ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:bg-brand/10 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                    >
                      <ChevronDown className="h-4 w-4 transition-transform duration-200 group-hover:translate-y-0.5" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="truncate text-sm text-muted">@{profile.username}</p>
                  {isSelf && accounts.length > 1 && (
                    <span className="inline-flex items-center rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand-deep dark:text-brand">
                      {accounts.length} accounts
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSelf ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<PencilLine className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/settings/edit-profile')}
                  >
                    Edit profile
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Settings2 className="h-3.5 w-3.5" />}
                    onClick={() => navigate('/settings')}
                  >
                    Settings
                  </Button>
                </>
              ) : (
                <>
                  <FollowButton
                    username={profile.username}
                    status={profile.followStatus}
                    isPrivate={profile.isPrivate}
                    size="md"
                    onChange={handleFollowChange}
                  />
                  {profile.followStatus === 'following' && (
                    <Button
                      variant="outline"
                      size="md"
                      loading={messaging}
                      leftIcon={<MessageCircle className="h-4 w-4" />}
                      onClick={() => void openMessage()}
                    >
                      Message
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {profile.isPrivate && (
              <Badge variant="outline" size="md">
                <Lock className="h-3 w-3" /> Private account
              </Badge>
            )}
            {profile.followStatus === 'requested' && (
              <Badge variant="brand" size="md">
                Follow request pending
              </Badge>
            )}
            {profile.followStatus === 'following' && !isSelf && (
              <Badge variant="success" size="md">
                Following
              </Badge>
            )}
          </div>

          {profile.bio && (
            <p className="mt-4 max-w-2xl whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/85">
              {profile.bio}
            </p>
          )}

          {profile.website && (
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-2 inline-flex max-w-full items-center gap-1.5 break-words text-[13px] font-semibold text-accent hover:underline"
            >
              <Globe2 className="h-3.5 w-3.5" />
              {profile.website.replace(/^https?:\/\//, '')}
            </a>
          )}

          {canViewConnections && (
            <div className="mt-5 grid grid-cols-3 gap-2">
              <div className="surface-soft px-3 py-2.5">
                <p className="text-lg font-extrabold text-ink">{compactNumber(profile.postsCount)}</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">Posts</p>
              </div>
              <button
                type="button"
                onClick={() => openList('followers')}
                className="surface-soft px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-brand/30"
              >
                <p className="text-lg font-extrabold text-ink">{compactNumber(profile.followersCount)}</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">Followers</p>
              </button>
              <button
                type="button"
                onClick={() => openList('following')}
                className="surface-soft px-3 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-brand/30"
              >
                <p className="text-lg font-extrabold text-ink">{compactNumber(profile.followingCount)}</p>
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-muted">Following</p>
              </button>
            </div>
          )}
        </div>
      </section>

      {canViewConnections && (
        <FollowListModal
          open={listTab !== null}
          onClose={() => setListTab(null)}
          username={profile.username}
          initialTab={listTab ?? 'followers'}
        />
      )}
    </>
  );
}
