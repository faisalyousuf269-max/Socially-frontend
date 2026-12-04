import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EyeOff, FileText, RefreshCw, Search, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { ListSkeleton } from '@/components/ui/Skeletons';
import { PageHeader } from '@/components/ui/PageHeader';
import { AdminPagination } from '@/components/admin/AdminPagination';
import { AdminStatusBadge } from '@/components/admin/AdminStatusBadge';
import { UnavailableNotice } from '@/components/settings/UnavailableNotice';
import { adminService } from '@/services/admin.service';
import { toastError, toastSuccess } from '@/store/toast.store';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import { fullNumber, timeAgo, truncate } from '@/utils/format';
import type { AdminListQuery, AdminPost } from '@/types/admin';

export default function AdminPostsPage() {
  useDocumentTitle('Admin posts');
  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [hidingId, setHidingId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<AdminPost | null>(null);
  const [removing, setRemoving] = useState(false);

  const posts = usePagedQuery<AdminPost, AdminListQuery>((page, filters) =>
    adminService.getPosts({ ...filters, page, limit: 20 }),
  {});

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    posts.applyFilters({
      search: searchInput.trim() || undefined,
      status: statusInput || undefined,
    });
  };

  const resetFilters = () => {
    setSearchInput('');
    setStatusInput('');
    posts.applyFilters({});
  };

  const hidePost = async (post: AdminPost) => {
    if (hidingId) return;
    setHidingId(post.id);
    try {
      await adminService.hidePost(post.id);
      toastSuccess('Post hidden', 'The post is no longer visible in member feeds.');
      await posts.reload();
    } catch (error) {
      toastError('Could not hide post', getErrorMessage(error));
    } finally {
      setHidingId(null);
    }
  };

  const removePost = async () => {
    if (!removeTarget || removing) return;
    setRemoving(true);
    try {
      await adminService.removePost(removeTarget.id);
      toastSuccess('Post removed', 'The post has been permanently removed from the platform.');
      setRemoveTarget(null);
      await posts.reload();
    } catch (error) {
      toastError('Could not remove post', getErrorMessage(error));
    } finally {
      setRemoving(false);
    }
  };

  const missingEndpoint = posts.errorStatus === 404 || posts.errorStatus === 501;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Posts"
        description="Review published content, hide posts from feeds or remove them permanently."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void posts.reload()}
            loading={posts.status === 'loading'}
            leftIcon={posts.status !== 'loading' ? <RefreshCw className="h-3.5 w-3.5" /> : undefined}
          >
            Refresh
          </Button>
        }
      />

      <form onSubmit={applyFilters} className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Input
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search captions, authors or post IDs"
            aria-label="Search posts"
            icon={<Search className="h-4 w-4" />}
          />
        </div>
        <div className="sm:w-44">
          <label htmlFor="post-status-filter" className="field-label">
            Status
          </label>
          <select
            id="post-status-filter"
            value={statusInput}
            onChange={(event) => setStatusInput(event.target.value)}
            className="field-base h-12"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="hidden">Hidden</option>
            <option value="removed">Removed</option>
          </select>
        </div>
        <div className="flex gap-2">
          <Button type="submit" size="md">
            Apply
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={resetFilters}>
            Reset
          </Button>
        </div>
      </form>

      <section className="surface-card p-4 sm:p-5" aria-busy={posts.status === 'loading'}>
        <p className="mb-2 text-xs font-semibold text-muted">
          {posts.status === 'success' ? `${fullNumber(posts.total)} posts` : 'Posts'}
        </p>

        {posts.status === 'loading' ? (
          <ListSkeleton count={6} />
        ) : missingEndpoint ? (
          <UnavailableNotice

            onRetry={() => void posts.reload()}
          />
        ) : posts.status === 'error' ? (
          <ErrorState
            compact
            title="Could not load posts"
            message={posts.error ?? 'We could not load posts just now.'}
            onRetry={() => void posts.reload()}
          />
        ) : posts.items.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No posts match those filters"
            description="Try a different search term or status filter."
          />
        ) : (
          <div className="divide-y divide-line">
            {posts.items.map((post) => {
              const media = post.media[0];

              return (
                <div key={post.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
                  <Link
                    to={`/post/${post.id}`}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-line/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
                    aria-label="Open post"
                  >
                    {media?.type === 'image' ? (
                      <img
                        src={media.url}
                        alt={media.alt ?? (post.caption || 'Post media')}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : media?.type === 'video' ? (
                      <video
                        src={media.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                        aria-label="Video post"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-muted">
                        <FileText className="h-5 w-5" />
                      </span>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <AdminStatusBadge status={post.status} />
                      {post.reportsCount > 0 && (
                        <Badge variant="danger">{fullNumber(post.reportsCount)} reports</Badge>
                      )}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[13px] font-medium leading-relaxed text-ink">
                      {post.caption ? truncate(post.caption, 180) : 'No caption'}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Avatar src={post.author.avatarUrl} name={post.author.name} size="xs" />
                        @{post.author.username}
                      </span>
                      <span>·</span>
                      <span>{timeAgo(post.createdAt)}</span>
                      <span>·</span>
                      <span>{fullNumber(post.likesCount)} likes</span>
                      <span>·</span>
                      <span>{fullNumber(post.commentsCount)} comments</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void hidePost(post)}
                      loading={hidingId === post.id}
                      disabled={post.status !== 'published' || Boolean(hidingId)}
                      leftIcon={<EyeOff className="h-3.5 w-3.5" />}
                    >
                      Hide
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger/10"
                      onClick={() => setRemoveTarget(post)}
                      disabled={post.status === 'removed'}
                      leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {posts.status === 'success' && (
          <AdminPagination
            page={posts.page}
            totalPages={posts.totalPages}
            total={posts.total}
            pageSize={posts.pageSize}
            onPageChange={posts.setPage}
          />
        )}
      </section>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove this post permanently?"
        description={
          removeTarget
            ? `The post by @${removeTarget.author.username} will be deleted from the platform. This action cannot be undone.`
            : ''
        }
        confirmLabel="Remove post"
        loading={removing}
        danger
        onConfirm={() => void removePost()}
        onClose={() => {
          if (!removing) setRemoveTarget(null);
        }}
      />
    </div>
  );
}
