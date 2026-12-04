import { useEffect, useRef, useState } from 'react';
import { Eye, Search, SearchX, X } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserRow } from '@/components/profile/UserRow';
import { storiesService } from '@/services/stories.service';
import { getErrorMessage } from '@/utils/api-error';
import { fullNumber, timeAgo } from '@/utils/format';
import type { StoryViewerEntry, StoryViewerList } from '@/types/story';

interface StoryViewersModalProps {
  open: boolean;
  storyId: string | null;
  onClose: () => void;
  onTotalChange?: (total: number) => void;
}

const PAGE_SIZE = 30;
const SEARCH_DELAY_MS = 300;

export function StoryViewersModal({
  open,
  storyId,
  onClose,
  onTotalChange,
}: StoryViewersModalProps) {
  const [data, setData] = useState<StoryViewerList | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const queryKeyRef = useRef('');

  useEffect(() => {
    if (open) return;
    setSearch('');
    setDebouncedSearch('');
    setError(null);
    setLoadMoreError(null);
    setRetryKey(0);
  }, [open, storyId]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timeout);
  }, [search]);

  queryKeyRef.current = `${storyId ?? ''}|${debouncedSearch}`;

  useEffect(() => {
    if (!open || !storyId) return;
    let active = true;
    setLoading(true);
    setError(null);
    setLoadMoreError(null);
    setData(null);
    storiesService
      .getViewers(storyId, {
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
      })
      .then((result) => {
        if (!active) return;
        setData(result);
        onTotalChange?.(result.total);
      })
      .catch((caught) => {
        if (active) setError(getErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, storyId, debouncedSearch, retryKey, onTotalChange]);

  const loadMore = async () => {
    if (!storyId || !data?.nextCursor || loadingMore) return;
    const requestKey = queryKeyRef.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const result = await storiesService.getViewers(storyId, {
        cursor: data.nextCursor,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
      });
      if (queryKeyRef.current !== requestKey) return;
      setData((current) => {
        if (!current) return result;
        const existing = new Set(current.viewers.map((viewer) => viewer.id));
        return {
          ...result,
          viewers: [
            ...current.viewers,
            ...result.viewers.filter((viewer) => !existing.has(viewer.id)),
          ],
        };
      });
      onTotalChange?.(result.total);
    } catch (caught) {
      if (queryKeyRef.current === requestKey) setLoadMoreError(getErrorMessage(caught));
    } finally {
      setLoadingMore(false);
    }
  };

  const metaFor = (viewer: StoryViewerEntry) =>
    [viewer.followsYou ? 'Follows you' : null, `Viewed ${timeAgo(viewer.viewedAt)}`]
      .filter(Boolean)
      .join(' · ');

  const viewerData = data?.storyId === storyId ? data : null;
  const total = viewerData?.total ?? 0;
  const showSearch = !loading && !error && total > 0;
  const showInitialLoading = loading || (open && !error && !viewerData);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Story viewers"
      description="Only you can see who viewed this story."
      size="sm"
      layer="nested"
    >
      <div className="space-y-4">
        {showSearch && (
          <Input
            type="search"
            name="viewer-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search viewers"
            aria-label="Search viewers by username"
            autoComplete="off"
            maxLength={80}
            icon={<Search className="h-4 w-4" />}
            rightElement={
              search ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear viewer search"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-line/50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : undefined
            }
          />
        )}

        {showInitialLoading ? (
          <ListSkeleton count={4} />
        ) : error ? (
          <div className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
            <p>{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => setRetryKey((value) => value + 1)}
            >
              Try again
            </Button>
          </div>
        ) : !viewerData || viewerData.total === 0 ? (
          <EmptyState
            icon={<Eye className="h-5 w-5" />}
            title="No views yet"
            description="When someone opens this story, they will appear here."
          />
        ) : viewerData.viewers.length === 0 ? (
          <EmptyState
            icon={<SearchX className="h-5 w-5" />}
            title="No viewers found"
            description={
              debouncedSearch
                ? `Nobody matches “${debouncedSearch}”.`
                : 'Viewer details are unavailable right now.'
            }
          />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
                {fullNumber(viewerData.total)} unique {viewerData.total === 1 ? 'view' : 'views'}
              </p>
              {debouncedSearch && (
                <p className="shrink-0 text-[11px] font-medium text-muted">
                  {fullNumber(viewerData.filteredTotal)} found
                </p>
              )}
            </div>

            <ul
              className="-mx-1 max-h-[min(52vh,420px)] space-y-1 overflow-y-auto overscroll-contain px-1"
              aria-label="Story viewers"
            >
              {viewerData.viewers.map((viewer) => (
                <li key={viewer.id}>
                  <UserRow user={viewer} description={metaFor(viewer)} />
                </li>
              ))}
            </ul>

            {loadMoreError && (
              <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-xs text-danger">
                {loadMoreError}
              </p>
            )}

            {viewerData.hasMore && (
              <Button
                variant="outline"
                size="sm"
                fullWidth
                loading={loadingMore}
                onClick={() => void loadMore()}
              >
                Load more viewers
              </Button>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
