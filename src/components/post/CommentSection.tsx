import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Heart, Loader2, MessageCircle, Reply, Send, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeletons';
import { commentsService } from '@/services/comments.service';
import { useAuthStore } from '@/store/auth.store';
import { toastError } from '@/store/toast.store';
import { useCursorQuery } from '@/hooks/useCursorQuery';
import { getErrorMessage } from '@/utils/api-error';
import { compactNumber, timeAgo } from '@/utils/format';
import { commentSchema, type CommentValues } from '@/schemas/forms.schema';
import type { Comment } from '@/types/post';
import { cn } from '@/utils/cn';

interface CommentSectionProps {
  postId: string;
  onCommentAdded?: () => void;
  onCommentRemoved?: () => void;
  onClose?: () => void;
}

interface CommentRowProps {
  comment: Comment;
  postId: string;
  currentUserId?: string;
  onLike: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  onReply: (comment: Comment) => void;
  depth?: number;
}

function CommentRow({
  comment,
  postId,
  currentUserId,
  onLike,
  onDelete,
  onReply,
  depth = 0,
}: CommentRowProps) {
  const [liking, setLiking] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const updated = comment.isLiked
        ? await commentsService.unlikeComment(postId, comment.id)
        : await commentsService.likeComment(postId, comment.id);
      onLike(updated);
    } catch (error) {
      toastError('Could not update comment', getErrorMessage(error));
    } finally {
      setLiking(false);
    }
  };

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    try {
      await commentsService.deleteComment(postId, comment.id);
      onDelete(comment);
    } catch (error) {
      toastError('Could not delete comment', getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={cn('flex gap-2.5', depth > 0 && 'ml-10 mt-3')}>
      <Link to={`/profile/${comment.author.username}`} className="shrink-0" aria-label={`View ${comment.author.name}`}>
        <Avatar src={comment.author.avatarUrl} name={comment.author.name} size="xs" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl bg-line/35 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Link
              to={`/profile/${comment.author.username}`}
              className="text-[12px] font-bold text-ink hover:underline"
            >
              {comment.author.username}
            </Link>
            {comment.author.isVerified && (
              <span className="text-[10px] font-bold text-accent" aria-label="Verified">
                ✓
              </span>
            )}
            <span className="text-[10px] text-muted">· {timeAgo(comment.createdAt)}</span>
          </div>
          <p className="mt-0.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-ink/90">
            {comment.text}
          </p>
        </div>
        <div className="mt-1 flex items-center gap-3 pl-1">
          <button
            type="button"
            onClick={() => void handleLike()}
            disabled={liking}
            aria-pressed={comment.isLiked}
            className={cn(
              'inline-flex items-center gap-1 text-[10px] font-semibold transition-colors',
              comment.isLiked ? 'text-brand' : 'text-muted hover:text-ink',
            )}
          >
            {liking ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Heart className={cn('h-3 w-3', comment.isLiked && 'fill-current')} />
            )}
            {comment.likesCount > 0 ? compactNumber(comment.likesCount) : 'Like'}
          </button>
          {depth === 0 && (
            <button
              type="button"
              onClick={() => onReply(comment)}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted transition-colors hover:text-ink"
            >
              <Reply className="h-3 w-3" /> Reply
            </button>
          )}
          {currentUserId === comment.author.id && (
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={deleting}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted transition-colors hover:text-danger"
            >
              {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
              Delete
            </button>
          )}
        </div>
        {comment.replies?.map((reply) => (
          <CommentRow
            key={reply.id}
            comment={reply}
            postId={postId}
            currentUserId={currentUserId}
            onLike={onLike}
            onDelete={onDelete}
            onReply={onReply}
            depth={depth + 1}
          />
        ))}
      </div>
    </div>
  );
}

export function CommentSection({ postId, onCommentAdded, onCommentRemoved, onClose }: CommentSectionProps) {
  const user = useAuthStore((state) => state.user);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const query = useCursorQuery<Comment>(`comments:${postId}`, (cursor) =>
    commentsService.getComments(postId, cursor),
  );

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CommentValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { text: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const comment = await commentsService.addComment(postId, values.text, replyTo?.id ?? null);
      if (replyTo) {
        await query.reload();
      } else {
        query.setItems((current) => [comment, ...current]);
      }
      reset();
      setReplyTo(null);
      onCommentAdded?.();
    } catch (error) {
      setError('text', { message: getErrorMessage(error) });
    }
  });

  const handleCommentUpdate = (updated: Comment) => {
    query.updateItem((item) => item.id === updated.id, () => updated);
    query.setItems((current) =>
      current.map((item) => ({
        ...item,
        replies: item.replies?.map((reply) => (reply.id === updated.id ? updated : reply)),
      })),
    );
  };

  const handleCommentDelete = (deleted: Comment) => {
    query.removeItem((item) => item.id === deleted.id);
    query.setItems((current) =>
      current.map((item) => ({
        ...item,
        replies: item.replies?.filter((reply) => reply.id !== deleted.id),
      })),
    );
    onCommentRemoved?.();
  };

  return (
    <div className="border-t border-line bg-surface">
      <div className="flex items-center justify-between px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink">
          <MessageCircle className="h-4 w-4 text-brand" />
          Comments
        </h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-semibold text-muted transition-colors hover:text-ink"
          >
            Hide comments
          </button>
        )}
      </div>

      <div className="max-h-[360px] space-y-4 overflow-y-auto px-4 pb-4 scrollbar-thin">
        {query.status === 'loading' ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="flex gap-2.5">
                <Skeleton className="h-7 w-7 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : query.status === 'error' ? (
          <div className="rounded-xl bg-danger/5 px-3 py-3 text-center">
            <p className="text-xs text-danger">{query.error}</p>
            <Button variant="ghost" size="sm" className="mt-1" onClick={() => void query.reload()}>
              Retry
            </Button>
          </div>
        ) : query.items.length === 0 ? (
          <p className="py-4 text-center text-xs text-muted">
            No comments yet. Start the conversation.
          </p>
        ) : (
          <>
            {query.items.map((comment) => (
              <CommentRow
                key={comment.id}
                comment={comment}
                postId={postId}
                currentUserId={user?.id}
                onLike={handleCommentUpdate}
                onDelete={handleCommentDelete}
                onReply={(target) => setReplyTo(target)}
              />
            ))}
            {query.hasMore && (
              <div className="flex justify-center">
                <Button
                  variant="ghost"
                  size="sm"
                  loading={query.loadingMore}
                  onClick={() => void query.loadMore()}
                >
                  View more comments
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <form onSubmit={onSubmit} className="border-t border-line px-4 py-3">
        {replyTo && (
          <div className="mb-2 flex items-center justify-between rounded-lg bg-brand/5 px-2.5 py-1.5">
            <span className="text-[10px] font-semibold text-brand">
              Replying to @{replyTo.author.username}
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="text-[10px] font-bold text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          {user && <Avatar src={user.avatarUrl} name={user.name} size="xs" />}
          <div className="min-w-0 flex-1">
            <Textarea
              {...register('text')}
              placeholder={replyTo ? `Reply to @${replyTo.author.username}…` : 'Add a comment…'}
              rows={1}
              className="min-h-10 resize-none rounded-xl py-2 text-[13px]"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void onSubmit();
                }
              }}
              aria-label="Comment text"
              error={errors.text?.message}
            />
          </div>
          <Button
            type="submit"
            size="icon"
            aria-label="Post comment"
            loading={isSubmitting}
            disabled={isSubmitting}
            className="mb-0.5 h-9 w-9"
          >
            {!isSubmitting && <Send className="h-4 w-4" />}
          </Button>
        </div>
      </form>
    </div>
  );
}
