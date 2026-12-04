import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeletons';
import { storiesService } from '@/services/stories.service';
import { realtimeService } from '@/services/realtime.service';
import { useAuthStore } from '@/store/auth.store';
import { getErrorMessage } from '@/utils/api-error';
import { notifyStoriesUpdated, STORIES_UPDATED_EVENT } from '@/utils/stories-events';
import { cn } from '@/utils/cn';
import type { StoryGroup } from '@/types/story';
import type { UserSummary } from '@/types/user';
import { StoryComposer } from './StoryComposer';
import { StoryViewer } from './StoryViewer';

interface ViewerState {
  groups: StoryGroup[];
  index: number;
}

export function StoriesBar() {
  const authUser = useAuthStore((state) => state.user);
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [viewer, setViewer] = useState<ViewerState | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(async (silent = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    if (!silent) setStatus('loading');
    try {
      const feed = await storiesService.getFeed();
      setGroups(feed.groups);
      setStatus('ready');
      setError(null);
    } catch (caught) {
      setError(getErrorMessage(caught));
      if (!silent) setStatus('error');
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const unsubscribe = realtimeService.subscribeToStories(() => {
      void load(true);
    });
    const onFocus = () => void load(true);
    const onUpdated = () => void load(true);
    window.addEventListener('focus', onFocus);
    window.addEventListener(STORIES_UPDATED_EVENT, onUpdated);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(STORIES_UPDATED_EVENT, onUpdated);
    };
  }, [load]);

  const ownUser = useMemo<UserSummary | null>(() => {
    if (!authUser) return null;
    return {
      id: authUser.id,
      name: authUser.name,
      username: authUser.username,
      avatarUrl: authUser.avatarUrl,
      isVerified: Boolean(authUser.emailVerified),
      isPrivate: Boolean(authUser.isPrivate),
      followStatus: 'self',
    };
  }, [authUser]);

  const ownGroup = useMemo<StoryGroup | null>(() => {
    if (!ownUser) return null;
    return (
      groups.find((group) => group.isOwn) ?? {
        user: ownUser,
        isOwn: true,
        hasUnseen: false,
        latestAt: null,
        stories: [],
      }
    );
  }, [groups, ownUser]);

  const others = groups.filter((group) => !group.isOwn && group.stories.length > 0);
  const viewGroups = useMemo(
    () => [ownGroup, ...others].filter((group): group is StoryGroup => Boolean(group && group.stories.length > 0)),
    [ownGroup, others],
  );

  if (!ownUser || !ownGroup) return null;

  const openGroup = (groupId: string) => {
    const index = viewGroups.findIndex((group) => group.user.id === groupId);
    if (index >= 0) setViewer({ groups: viewGroups, index });
  };

  const handleOwnClick = () => {
    if (ownGroup.stories.length > 0) {
      openGroup(ownUser.id);
    } else {
      setComposerOpen(true);
    }
  };

  return (
    <>
      <section className="surface-card p-3 sm:p-4" aria-label="Stories">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-muted">Stories</h2>
          {status === 'error' && (
            <button
              type="button"
              onClick={() => void load()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
            >
              <RefreshCw className="h-3 w-3" /> Retry
            </button>
          )}
        </div>

        {status === 'loading' ? (
          <div className="mt-3 flex gap-4 overflow-hidden pb-1">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex w-[72px] shrink-0 flex-col items-center gap-2">
                <Skeleton className="h-16 w-16 rounded-full" />
                <Skeleton className="h-2.5 w-12" />
              </div>
            ))}
          </div>
        ) : status === 'error' ? (
          <p className="mt-3 px-1 text-xs text-muted">
            {error ?? 'We could not load stories just now.'} Try again in a moment.
          </p>
        ) : (
          <div className="hide-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1 sm:gap-4">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={handleOwnClick}
                className="flex w-[76px] flex-col items-center gap-1.5 focus-visible:outline-none"
              >
                <span
                  className={cn(
                    'flex h-[76px] w-[76px] items-center justify-center rounded-full p-[2px]',
                    ownGroup.stories.length > 0
                      ? 'ring-gradient shadow-[0_0_20px_-5px_rgb(94_231_255/0.5)]'
                      : 'bg-line',
                  )}
                >
                  <span className="h-full w-full rounded-full bg-surface p-[2px]">
                    <Avatar src={ownUser.avatarUrl} name={ownUser.name} size="fill" />
                  </span>
                </span>
                <span className="max-w-[76px] truncate text-[11px] font-semibold text-ink">
                  Your story
                </span>
              </button>
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                aria-label="Create a new story"
                className="brand-gradient absolute -bottom-0.5 right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface text-[#1a140b] shadow-glow transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {others.map((group) => (
              <button
                key={group.user.id}
                type="button"
                onClick={() => openGroup(group.user.id)}
                className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 focus-visible:outline-none"
                aria-label={`View ${group.user.username}'s story`}
              >
                <span
                  className={cn(
                    'flex h-[76px] w-[76px] items-center justify-center rounded-full p-[2px] transition',
                    group.hasUnseen
                      ? 'ring-gradient shadow-[0_0_20px_-5px_rgb(94_231_255/0.5)]'
                      : 'bg-line',
                  )}
                >
                  <span className="h-full w-full rounded-full bg-surface p-[2px]">
                    <Avatar src={group.user.avatarUrl} name={group.user.name} size="fill" />
                  </span>
                </span>
                <span
                  className={cn(
                    'max-w-[76px] truncate text-[11px]',
                    group.hasUnseen ? 'font-bold text-ink' : 'font-medium text-muted',
                  )}
                >
                  {group.user.username}
                </span>
              </button>
            ))}

            {others.length === 0 && (
              <div className="flex items-center px-1 text-[11px] leading-relaxed text-muted">
                Stories from people you follow will appear here.
              </div>
            )}
          </div>
        )}
      </section>

      <StoryComposer
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
        onPublished={() => {
          notifyStoriesUpdated();
          void load(true);
        }}
      />

      {viewer && (
        <StoryViewer
          groups={viewer.groups}
          initialGroupIndex={viewer.index}
          onClose={() => {
            setViewer(null);
            void load(true);
          }}
          onChanged={() => {
            void load(true);
          }}
        />
      )}
    </>
  );
}
