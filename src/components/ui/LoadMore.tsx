import { RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { Spinner } from './Spinner';
import { useIntersection } from '@/hooks/useIntersection';

interface LoadMoreProps {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  error?: string | null;
  isEmpty?: boolean;
}

export function LoadMore({ hasMore, loading, onLoadMore, error, isEmpty = false }: LoadMoreProps) {
  const sentinelRef = useIntersection(onLoadMore, { enabled: hasMore && !loading && !error });

  if (error) {
    return (
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <p className="text-xs text-muted">{error}</p>
        <Button variant="outline" size="sm" onClick={onLoadMore} leftIcon={<RefreshCw className="h-3.5 w-3.5" />}>
          Retry loading more
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner label="Loading more" />
      </div>
    );
  }

  if (hasMore) {
    return (
      <div ref={sentinelRef} className="flex justify-center py-6">
        <Button variant="ghost" size="sm" onClick={onLoadMore}>
          Load more
        </Button>
      </div>
    );
  }

  if (!isEmpty) {
    return <p className="py-8 text-center text-xs font-medium text-muted">You’re all caught up.</p>;
  }

  return null;
}
