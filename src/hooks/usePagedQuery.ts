import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage, normalizeApiError } from '@/utils/api-error';

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface PagedQueryState<T, F> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  filters: F;
  status: 'idle' | 'loading' | 'success' | 'error';
  error: string | null;
  errorStatus: number | null;
  setPage: (page: number) => void;
  applyFilters: (filters: F) => void;
  reload: () => Promise<void>;
}

export function usePagedQuery<T, F extends object>(
  fetchPage: (page: number, filters: F) => Promise<PagedResult<T>>,
  initialFilters: F,
  options: { enabled?: boolean } = {},
): PagedQueryState<T, F> {
  const enabled = options.enabled ?? true;
  const fetcherRef = useRef(fetchPage);
  fetcherRef.current = fetchPage;

  const requestId = useRef(0);
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState<F>(initialFilters);
  const [status, setStatus] = useState<PagedQueryState<T, F>['status']>('idle');
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);

  const reload = useCallback(async () => {
    if (!enabled) return;
    const id = ++requestId.current;
    setStatus('loading');
    setError(null);
    setErrorStatus(null);

    try {
      const result = await fetcherRef.current(page, filters);
      if (id !== requestId.current) return;
      setItems(result.items);
      setTotal(result.total);
      setPageSize(result.pageSize);
      setTotalPages(Math.max(result.totalPages, 1));
      setStatus('success');
    } catch (caught) {
      if (id !== requestId.current) return;
      setItems([]);
      setTotal(0);
      setTotalPages(1);
      setStatus('error');
      setError(getErrorMessage(caught));
      setErrorStatus(normalizeApiError(caught).status);
    }
  }, [enabled, filters, page]);

  const applyFilters = useCallback((next: F) => {
    setPage(1);
    setFilters(next);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      return;
    }
    void reload();
    return () => {
      requestId.current += 1;
    };
  }, [enabled, reload]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    filters,
    status,
    error,
    errorStatus,
    setPage,
    applyFilters,
    reload,
  };
}
