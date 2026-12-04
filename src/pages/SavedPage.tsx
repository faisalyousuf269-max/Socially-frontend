import { useEffect, useState } from 'react';
import { Bookmark, FolderOpen, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GridSkeleton, Skeleton } from '@/components/ui/Skeletons';
import { LoadMore } from '@/components/ui/LoadMore';
import { PostGrid } from '@/components/post/PostGrid';
import { savedService } from '@/services/saved.service';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import type { Post } from '@/types/post';
import type { SavedCollection } from '@/types/discovery';
import { cn } from '@/utils/cn';

export default function SavedPage() {
  useDocumentTitle('Saved');
  const [collections, setCollections] = useState<SavedCollection[]>([]);
  const [collectionsLoading, setCollectionsLoading] = useState(true);
  const [collectionsError, setCollectionsError] = useState<string | null>(null);
  const [collectionsReloadKey, setCollectionsReloadKey] = useState(0);
  const [activeCollection, setActiveCollection] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setCollectionsLoading(true);
    setCollectionsError(null);

    savedService
      .getCollections()
      .then((result) => {
        if (active) setCollections(result);
      })
      .catch((error) => {
        if (active) setCollectionsError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setCollectionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [collectionsReloadKey]);

  const query = useCursorQuery<Post>(
    `saved:${activeCollection ?? 'all'}`,
    (cursor) => savedService.getSavedPosts(cursor, 24, activeCollection),
  );

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <PageHeader
        eyebrow="Your library"
        title="Saved"
        description="The posts you keep close, organised by the collections you create."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void query.reload()}
            loading={query.status === 'loading'}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>
        }
      />

      <div className="mt-6">
        {collectionsLoading ? (
          <div className="mb-6 flex gap-3">
            <Skeleton className="h-24 w-36 rounded-2xl" />
            <Skeleton className="h-24 w-36 rounded-2xl" />
          </div>
        ) : collectionsError ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/70 px-4 py-3">
            <p className="text-xs text-muted">Collections are unavailable: {collectionsError}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCollectionsReloadKey((current) => current + 1)}
            >
              Retry
            </Button>
          </div>
        ) : collections.length > 0 ? (
          <div className="hide-scrollbar mb-6 flex gap-3 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setActiveCollection(null)}
              className={cn(
                'flex h-24 w-36 shrink-0 flex-col justify-between rounded-2xl border p-3 text-left transition-colors',
                activeCollection === null
                  ? 'border-brand/40 bg-brand/10'
                  : 'border-line bg-surface hover:bg-line/30',
              )}
            >
              <Bookmark
                className={cn(
                  'h-5 w-5',
                  activeCollection === null ? 'text-brand' : 'text-muted',
                )}
              />
              <span>
                <span className="block text-[12px] font-bold text-ink">All saved</span>
                <span className="text-[10px] text-muted">Everything you saved</span>
              </span>
            </button>
            {collections.map((collection) => {
              const hasCover = Boolean(collection.coverUrl);
              return (
                <button
                  key={collection.id}
                  type="button"
                  onClick={() => setActiveCollection(collection.id)}
                  className={cn(
                    'relative flex h-24 w-36 shrink-0 flex-col justify-end overflow-hidden rounded-2xl border p-3 text-left transition-colors',
                    activeCollection === collection.id
                      ? 'border-brand/40 bg-brand/10'
                      : 'border-line bg-surface hover:bg-line/30',
                  )}
                >
                  {hasCover && (
                    <>
                      <img
                        src={collection.coverUrl ?? undefined}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    </>
                  )}
                  <span
                    className={cn(
                      'relative flex items-center gap-1.5 text-[10px] font-semibold',
                      hasCover ? 'text-white/80' : 'text-muted',
                    )}
                  >
                    <FolderOpen className="h-3 w-3" />
                    {collection.postCount} saved
                  </span>
                  <span
                    className={cn(
                      'relative block truncate text-[12px] font-bold',
                      hasCover ? 'text-white' : 'text-ink',
                    )}
                  >
                    {collection.name}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {query.status === 'loading' ? (
          <GridSkeleton count={12} />
        ) : query.status === 'error' ? (
          <ErrorState
            message={query.error ?? 'Could not load saved posts.'}
            onRetry={() => void query.reload()}
          />
        ) : query.items.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" />}
            title={activeCollection ? 'This collection is empty' : 'Nothing saved yet'}
            description={
              activeCollection
                ? 'Save posts into this collection and they will appear here.'
                : 'Tap the bookmark on any post to keep it here for later. Your saved library is private to you.'
            }
          />
        ) : (
          <>
            <PostGrid
              posts={query.items}
              ariaLabel={activeCollection ? 'Saved posts in collection' : 'All saved posts'}
            />
            <LoadMore
              hasMore={query.hasMore}
              loading={query.loadingMore}
              onLoadMore={() => void query.loadMore()}
            />
          </>
        )}
      </div>
    </div>
  );
}
