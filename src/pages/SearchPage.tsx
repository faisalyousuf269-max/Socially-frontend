import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Hash, Search as SearchIcon, Sparkles, TrendingUp, Users, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tabs } from '@/components/ui/Tabs';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { ListSkeleton, GridSkeleton, Skeleton } from '@/components/ui/Skeletons';
import { UserRow } from '@/components/profile/UserRow';
import { PostGrid } from '@/components/post/PostGrid';
import { searchService } from '@/services/search.service';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { compactNumber } from '@/utils/format';
import { getErrorMessage } from '@/utils/api-error';
import type { SearchResults, TrendingResults } from '@/types/discovery';
import type { UserSummary } from '@/types/user';

type SearchTab = 'all' | 'people' | 'tags' | 'posts';

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q')?.trim() ?? '';
  const [input, setInput] = useState(q);
  const [tab, setTab] = useState<SearchTab>('all');

  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [trending, setTrending] = useState<TrendingResults | null>(null);
  const [suggestedUsers, setSuggestedUsers] = useState<UserSummary[]>([]);
  const [discoveryLoading, setDiscoveryLoading] = useState(true);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [discoveryReloadKey, setDiscoveryReloadKey] = useState(0);

  useDocumentTitle(q ? `Search: ${q}` : 'Search');

  useEffect(() => {
    setInput(q);
  }, [q]);

  useEffect(() => {
    if (!q) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setTab('all');

    searchService
      .search(q)
      .then((data) => {
        if (active) setResults(data);
      })
      .catch((caught) => {
        if (active) {
          setResults(null);
          setError(getErrorMessage(caught));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, reloadKey]);

  useEffect(() => {
    let active = true;
    setDiscoveryLoading(true);
    setDiscoveryError(null);

    Promise.allSettled([searchService.getTrending(), searchService.getDiscoverUsers(6)])
      .then(([trendingResult, usersResult]) => {
        if (!active) return;
        if (trendingResult.status === 'fulfilled') setTrending(trendingResult.value);
        if (usersResult.status === 'fulfilled') setSuggestedUsers(usersResult.value.users);

        if (trendingResult.status === 'rejected' && usersResult.status === 'rejected') {
          setDiscoveryError(getErrorMessage(trendingResult.reason));
        }
      })
      .finally(() => {
        if (active) setDiscoveryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [discoveryReloadKey]);

  const applyQuery = useCallback(
    (value: string) => {
      setInput(value);
      const nextParams = new URLSearchParams(searchParams);
      if (value.trim()) nextParams.set('q', value.trim());
      else nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    applyQuery(input);
  };

  const totalResults = results
    ? results.users.length + results.hashtags.length + results.posts.length
    : 0;

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <PageHeader
        eyebrow="Find your people"
        title="Search"
        description="Discover people, hashtags and public posts from across SOCIALY."
      />

      <form onSubmit={handleSubmit} className="mt-6 flex items-center gap-2" role="search">
        <div className="min-w-0 flex-1">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search people, #hashtags or posts"
            aria-label="Search SOCIALY"
            icon={<SearchIcon className="h-4 w-4" />}
            autoComplete="off"
            rightElement={
              input ? (
                <button
                  type="button"
                  onClick={() => applyQuery('')}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-line/50 hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null
            }
          />
        </div>
        <Button type="submit" size="md" className="h-12 shrink-0" leftIcon={<SearchIcon className="h-4 w-4" />}>
          Search
        </Button>
      </form>

      {q ? (
        <div className="mt-6">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-11 w-full rounded-2xl" />
              <ListSkeleton count={4} />
              <GridSkeleton count={6} />
            </div>
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => setReloadKey((current) => current + 1)}
            />
          ) : results && totalResults === 0 ? (
            <EmptyState
              icon={<SearchIcon className="h-6 w-6" />}
              title={`No results for “${q}”`}
              description="Try a different name, username or hashtag."
            />
          ) : results ? (
            <div className="space-y-6">
              <Tabs
                ariaLabel="Search result filters"
                value={tab}
                onChange={setTab}
                items={[
                  { value: 'all', label: 'All', count: totalResults },
                  { value: 'people', label: 'People', count: results.users.length },
                  { value: 'tags', label: 'Tags', count: results.hashtags.length },
                  { value: 'posts', label: 'Posts', count: results.posts.length },
                ]}
              />

              {(tab === 'all' || tab === 'people') && results.users.length > 0 && (
                <section className="surface-card p-4 sm:p-5">
                  <div className="mb-2 flex items-center gap-2">
                    <Users className="h-4 w-4 text-accent" />
                    <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">People</h2>
                  </div>
                  <div className="divide-y divide-line">
                    {results.users.map((person) => (
                      <UserRow key={person.id} user={person} />
                    ))}
                  </div>
                </section>
              )}

              {(tab === 'all' || tab === 'tags') && results.hashtags.length > 0 && (
                <section className="surface-card p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Hash className="h-4 w-4 text-brand" />
                    <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">Hashtags</h2>
                  </div>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {results.hashtags.map((tag) => (
                      <li key={tag.name}>
                        <button
                          type="button"
                          onClick={() => applyQuery(`#${tag.name}`)}
                          className="flex w-full items-center gap-3 rounded-xl border border-line bg-canvas/40 px-3 py-3 text-left transition-colors hover:border-brand/30 hover:bg-brand/5"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-brand">
                            <Hash className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-bold text-ink">
                              #{tag.name}
                            </span>
                            <span className="text-[11px] text-muted">
                              {compactNumber(tag.postCount)} posts
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {(tab === 'all' || tab === 'posts') && results.posts.length > 0 && (
                <section className="surface-card p-4 sm:p-5">
                  <div className="mb-3 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-brand" />
                    <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">Posts</h2>
                  </div>
                  <PostGrid posts={results.posts} ariaLabel={`Posts matching ${q}`} />
                </section>
              )}

              {tab !== 'all' &&
                ((tab === 'people' && results.users.length === 0) ||
                  (tab === 'tags' && results.hashtags.length === 0) ||
                  (tab === 'posts' && results.posts.length === 0)) && (
                  <EmptyState
                    icon={<SearchIcon className="h-6 w-6" />}
                    title={`No ${tab} found`}
                    description={`No ${tab} matched “${q}”. Try a broader search.`}
                  />
                )}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {discoveryError ? (
            <ErrorState
              title="Discovery unavailable"
              message={discoveryError}
              onRetry={() => setDiscoveryReloadKey((current) => current + 1)}
              compact
            />
          ) : discoveryLoading ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="surface-card space-y-4 p-5">
                <Skeleton className="h-4 w-28" />
                <ListSkeleton count={3} />
              </div>
              <div className="surface-card space-y-4 p-5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              <section className="surface-card p-5">
                <div className="mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-brand" />
                  <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">
                    Trending hashtags
                  </h2>
                </div>
                {trending && trending.hashtags.length > 0 ? (
                  <ul className="space-y-1">
                    {trending.hashtags.map((tag) => (
                      <li key={tag.name}>
                        <button
                          type="button"
                          onClick={() => applyQuery(`#${tag.name}`)}
                          className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-line/40"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand/10 text-brand">
                            <Hash className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-bold text-ink">
                              #{tag.name}
                            </span>
                            <span className="text-[11px] text-muted">
                              {compactNumber(tag.postCount)} posts
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-xs text-muted">
                    Trending hashtags will appear as the community posts.
                  </p>
                )}
              </section>

              <section className="surface-card p-5">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-accent" />
                    <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-ink">
                      People to follow
                    </h2>
                  </div>
                  <Link to="/explore" className="text-[11px] font-bold text-brand hover:underline">
                    Explore
                  </Link>
                </div>
                {suggestedUsers.length > 0 ? (
                  <div className="divide-y divide-line">
                    {suggestedUsers.map((person) => (
                      <UserRow key={person.id} user={person} />
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-center text-xs text-muted">
                    Suggestions will appear as the community grows.
                  </p>
                )}
              </section>
            </div>
          )}

          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line px-6 py-10 text-center">
            <SearchIcon className="h-7 w-7 text-muted" />
            <h2 className="mt-3 text-base font-bold text-ink">Search the whole community</h2>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Find people by name or username, explore hashtags and discover public posts. Type a
              search above and press Enter.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
