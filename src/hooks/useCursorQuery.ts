import { useCallback, useEffect, useRef, useState } from 'react';
import type { CursorPage } from '@/types/api';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';

interface CursorQueryState<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
  status: 'idle' | 'loading' | 'success' | 'error';
  loadingMore: boolean;
  refreshing: boolean;
  error: string | null;
  errorStatus: number | null;
  reload: () => Promise<void>;
  /** Re-fetches the first page while keeping the current items until it lands. */
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  updateItem: (matcher: (item: T) => boolean, updater: (item: T) => T) => void;
  removeItem: (matcher: (item: T) => boolean) => void;
}

export function useCursorQuery<T>(
  key: string,
  fetchPage: (cursor: string | null) => Promise<CursorPage<T>>,
  options: { enabled?: boolean } = {},
): CursorQueryState<T> {
  const enabled = options.enabled ?? true;
  const fetcherRef = useRef(fetchPage);
  fetcherRef.current = fetchPage;

  const requestId = useRef(0);
  const [items, setItems] = useState<T[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<CursorQueryState<T>['status']>('idle');
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const id = ++requestId.current;
    setStatus('loading');
    setError(null);
    setErrorStatus(null);
    try {
      const page = await fetcherRef.current(null);
      if (id !== requestId.current) return;
      setItems(page.items);
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
      setStatus('success');
    } catch (caught) {
      if (id !== requestId.current) return;
      setItems([]);
      setNextCursor(null);
      setHasMore(false);
      setStatus('error');
      setError(getErrorMessage(caught));
      setErrorStatus(normalizeApiError(caught).status);
    }
  }, [enabled]);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    const id = ++requestId.current;
    setRefreshing(true);
    try {
      const page = await fetcherRef.current(null);
      if (id !== requestId.current) return;
      setItems(page.items);
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
      setStatus('success');
      setError(null);
      setErrorStatus(null);
    } catch (caught) {
      if (id !== requestId.current) return;
      setError(getErrorMessage(caught));
      setErrorStatus(normalizeApiError(caught).status);
    } finally {
      if (id === requestId.current) setRefreshing(false);
    }
  }, [enabled]);

  const loadMore = useCallback(async () => {
    if (!enabled || loadingMore || !hasMore || !nextCursor) return;
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const page = await fetcherRef.current(nextCursor);
      if (id !== requestId.current) return;
      setItems((current) => {
        const existing = new Set(
          current.map((item) => (typeof item === 'object' && item && 'id' in item ? String(item.id) : '')),
        );
        const fresh = page.items.filter((item) => {
          if (typeof item !== 'object' || !item || !('id' in item)) return true;
          return !existing.has(String(item.id));
        });
        return [...current, ...fresh];
      });
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch (caught) {
      setError(getErrorMessage(caught));
      setErrorStatus(normalizeApiError(caught).status);
    } finally {
      setLoadingMore(false);
    }
  }, [enabled, hasMore, loadingMore, nextCursor]);

  const updateItem = useCallback((matcher: (item: T) => boolean, updater: (item: T) => T) => {
    setItems((current) => current.map((item) => (matcher(item) ? updater(item) : item)));
  }, []);

  const removeItem = useCallback((matcher: (item: T) => boolean) => {
    setItems((current) => current.filter((item) => !matcher(item)));
  }, []);

  useEffect(() => {
    if (!enabled) {
      // Cancel any in-flight request and drop cached items so revoked access
      // can never leave private content rendered from an earlier fetch.
      requestId.current += 1;
      setItems([]);
      setNextCursor(null);
      setHasMore(false);
      setStatus('idle');
      setLoadingMore(false);
      setRefreshing(false);
      setError(null);
      setErrorStatus(null);
      return;
    }
    void reload();
    return () => {
      requestId.current += 1;
    };
  }, [key, enabled, reload]);

  return {
    items,
    nextCursor,
    hasMore,
    status,
    loadingMore,
    refreshing,
    error,
    errorStatus,
    reload,
    refresh,
    loadMore,
    setItems,
    updateItem,
    removeItem,
  };
}
