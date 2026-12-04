import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Clapperboard,
  Clock3,
  Compass,
  Hash,
  Images,
  Layers,
  Play,
  RefreshCw,
  Search as SearchIcon,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { GridSkeleton } from '@/components/ui/Skeletons';
import { LoadMore } from '@/components/ui/LoadMore';
import { ExploreGrid } from '@/components/post/ExploreGrid';
import {
  feedService,
  type ExploreSort,
  type ExploreType,
} from '@/services/feed.service';
import { searchService } from '@/services/search.service';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';
import type { Hashtag } from '@/types/discovery';
import type { Post } from '@/types/post';

const TYPES: ExploreType[] = ['all', 'posts', 'reels', 'images', 'videos'];
const SORTS: ExploreSort[] = ['recent', 'trending'];

function pickType(value: string | null): ExploreType {
  return TYPES.includes(value as ExploreType) ? (value as ExploreType) : 'all';
}

function pickSort(value: string | null): ExploreSort {
  return SORTS.includes(value as ExploreSort) ? (value as ExploreSort) : 'recent';
}

const typeItems = [
  { value: 'all' as const, label: 'All', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { value: 'posts' as const, label: 'Posts', icon: <Layers className="h-3.5 w-3.5" /> },
  { value: 'reels' as const, label: 'Reels', icon: <Clapperboard className="h-3.5 w-3.5" /> },
  { value: 'images' as const, label: 'Photos', icon: <Images className="h-3.5 w-3.5" /> },
  { value: 'videos' as const, label: 'Videos', icon: <Play className="h-3.5 w-3.5" /> },
];

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q')?.trim() ?? '';
  const type = pickType(searchParams.get('type'));
  const sort = pickSort(searchParams.get('sort'));
  const hashtag = searchParams.get('hashtag')?.trim().replace(/^#/, '') ?? '';

  const [input, setInput] = useState(q);
  const [trendingTags, setTrendingTags] = useState<Hashtag[]>([]);

  useDocumentTitle(q ? `Explore: ${q}` : hashtag ? `Explore: #${hashtag}` : 'Explore');

  useEffect(() => {
    setInput(q);
  }, [q]);

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(updates)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = input.trim();
      if (trimmed === q) return;
      updateParams({ q: trimmed || null });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [input, q, updateParams]);

  useEffect(() => {
    let active = true;
    searchService
      .getTrending()
      .then((data) => {
        if (active) setTrendingTags(data.hashtags.slice(0, 8));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const filtersActive = Boolean(q || hashtag || type !== 'all' || sort !== 'recent');
  const queryKey = `explore:${type}:${sort}:${q}:${hashtag}`;
  const query = useCursorQuery<Post>(queryKey, (cursor) =>
    feedService.getExplore(cursor, undefined, { type, sort, q, hashtag }),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateParams({ q: input.trim() || null });
  };

  const clearFilters = () => {
    setInput('');
    setSearchParams({}, { replace: true });
  };

  const emptyTitle = q
    ? `No results for "${q}"`
    : hashtag
      ? `#${hashtag} has no posts yet`
      : type === 'reels'
        ? 'No reels to explore yet'
        : type === 'videos'
          ? 'No videos to explore yet'
          : type === 'images'
            ? 'No photos to explore yet'
            : 'Nothing to explore yet';

  const emptyDescription = filtersActive
    ? 'Try a different search, hashtag or filter. Public posts and reels from everyone on SOCIALY appear here.'
    : 'Public posts and reels from across the SOCIALY community will appear here as people share. Check back soon.';

  return (
    <div className="mx-auto w-full max-w-[1120px]">
      <PageHeader
        eyebrow="Discover"
        title="Explore"
        description="Search every public post, photo and reel on SOCIALY, from creators across the whole community."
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

      <form onSubmit={handleSubmit} className="mt-6 flex items-center gap-2" role="search">
        <div className="min-w-0 flex-1">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search posts, reels, #hashtags or people"
            aria-label="Search explore"
            icon={<SearchIcon className="h-4 w-4" />}
            autoComplete="off"
            rightElement={
              input ? (
                <button
                  type="button"
                  onClick={() => {
                    setInput('');
                    updateParams({ q: null });
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-line/50 hover:text-ink"
                  aria-label="Clear explore search"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null
            }
          />
        </div>
        <Button
          type="submit"
          size="md"
          className="h-12 shrink-0"
          leftIcon={<SearchIcon className="h-4 w-4" />}
        >
          Search
        </Button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link
          to={q ? `/search?q=${encodeURIComponent(q)}` : '/search'}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:border-brand/30 hover:text-brand"
        >
          <Users className="h-3.5 w-3.5" />
          Find people &amp; tags
        </Link>

        {sort === 'recent' ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-[11px] font-bold text-brand">
            <Clock3 className="h-3.5 w-3.5" /> Newest first
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-[11px] font-bold text-brand">
            <TrendingUp className="h-3.5 w-3.5" /> Trending first
          </span>
        )}

        {hashtag && (
          <button
            type="button"
            onClick={() => updateParams({ hashtag: null })}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-[11px] font-bold text-brand transition-colors hover:bg-brand/15"
            aria-label={`Remove hashtag filter ${hashtag}`}
          >
            <Hash className="h-3.5 w-3.5" /> {hashtag}
            <X className="h-3 w-3" />
          </button>
        )}

        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-muted transition-colors hover:bg-line/50 hover:text-ink"
          >
            Reset filters
          </button>
        )}
      </div>

      {trendingTags.length > 0 && (
        <div className="hide-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1" aria-label="Trending hashtags">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
            <TrendingUp className="h-3.5 w-3.5 text-accent" /> Trending
          </span>
          {trendingTags.map((tag) => (
            <button
              key={tag.name}
              type="button"
              onClick={() => updateParams({ hashtag: tag.name, q: null })}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors',
                hashtag === tag.name
                  ? 'border-brand/30 bg-brand/10 text-brand'
                  : 'border-line bg-surface text-ink hover:border-brand/30 hover:text-brand',
              )}
            >
              #{tag.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          ariaLabel="Explore content filters"
          value={type}
          onChange={(value) => updateParams({ type: value === 'all' ? null : value })}
          items={typeItems}
          className="flex-1"
        />

        <div
          className="inline-flex shrink-0 rounded-2xl border border-line bg-surface p-1"
          role="group"
          aria-label="Explore sort order"
        >
          <button
            type="button"
            onClick={() => updateParams({ sort: null })}
            aria-pressed={sort === 'recent'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30',
              sort === 'recent' ? 'bg-brand/10 text-brand' : 'text-muted hover:text-ink',
            )}
          >
            <Clock3 className="h-3.5 w-3.5" /> Recent
          </button>
          <button
            type="button"
            onClick={() => updateParams({ sort: 'trending' })}
            aria-pressed={sort === 'trending'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30',
              sort === 'trending' ? 'bg-brand/10 text-brand' : 'text-muted hover:text-ink',
            )}
          >
            <TrendingUp className="h-3.5 w-3.5" /> Trending
          </button>
        </div>
      </div>

      <div className="mt-4">
        {query.status === 'loading' ? (
          <GridSkeleton count={12} />
        ) : query.status === 'error' ? (
          <ErrorState
            message={query.error ?? 'Could not load explore content.'}
            onRetry={() => void query.reload()}
          />
        ) : query.items.length === 0 ? (
          <EmptyState
            icon={<Compass className="h-6 w-6" />}
            title={emptyTitle}
            description={emptyDescription}
            action={
              filtersActive ? (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <ExploreGrid posts={query.items} ariaLabel="Explore posts and reels" />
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
