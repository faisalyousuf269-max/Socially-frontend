import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  Flag,
  Heart,
  Image as ImageIcon,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Send,
  Trash2,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Dropdown, DropdownItem } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { SharePostModal } from '@/components/messages/SharePostModal';
import { CommentSection } from './CommentSection';
import { PostMediaCarousel } from './PostMediaCarousel';
import { likesService } from '@/services/likes.service';
import { savedService } from '@/services/saved.service';
import { postsService } from '@/services/posts.service';
import { useAuthStore } from '@/store/auth.store';
import { toastError, toastInfo, toastSuccess } from '@/store/toast.store';
import { getErrorMessage } from '@/utils/api-error';
import { compactNumber, timeAgo } from '@/utils/format';
import { buildPostUrl } from '@/utils/url';
import type { Post } from '@/types/post';
import { cn } from '@/utils/cn';

interface PostCardProps {
  post: Post;
  onChange: (post: Post) => void;
  onDeleted?: () => void;
  defaultCommentsOpen?: boolean;
  className?: string;
  active?: boolean;
  autoPlayVideo?: boolean;
  shouldLoad?: boolean;
}

const reportReasons = [
  'Spam or misleading',
  'Hate speech or symbols',
  'Harassment or bullying',
  'Nudity or sexual content',
  'Violence or dangerous content',
  'Misinformation',
  'Other',
];

function renderCaption(caption: string): ReactNode {
  const parts = caption.split(/(#[\p{L}\p{N}_]+|@[a-zA-Z0-9._]+)/gu);
  return parts.map((part, index) => {
    if (part.startsWith('#')) {
      return (
        <Link
          key={`${part}-${index}`}
          to={`/search?q=${encodeURIComponent(part)}`}
          className="font-semibold text-accent hover:underline"
        >
          {part}
        </Link>
      );
    }
    if (part.startsWith('@')) {
      return (
        <Link
          key={`${part}-${index}`}
          to={`/profile/${part.slice(1)}`}
          className="font-semibold text-accent hover:underline"
        >
          {part}
        </Link>
      );
    }
    return <span key={`${part}-${index}`}>{part}</span>;
  });
}

export function PostCard({
  post,
  onChange,
  onDeleted,
  defaultCommentsOpen = false,
  className,
  active = false,
  autoPlayVideo = false,
  shouldLoad = true,
}: PostCardProps) {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [liking, setLiking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [dmShareOpen, setDmShareOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(reportReasons[0]);
  const [reporting, setReporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = user?.id === post.author.id;
  const isLongCaption = post.caption.length > 180;

  const toggleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const result = post.isLiked
        ? await likesService.unlikePost(post.id)
        : await likesService.likePost(post.id);
      onChange({ ...post, isLiked: result.isLiked, likesCount: result.likesCount });
    } catch (error) {
      toastError('Could not update like', getErrorMessage(error));
    } finally {
      setLiking(false);
    }
  };

  const toggleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const result = post.isSaved
        ? await savedService.unsavePost(post.id)
        : await savedService.savePost(post.id);
      onChange({ ...post, isSaved: result.isSaved });
    } catch (error) {
      toastError('Could not update saved post', getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const sharePost = async () => {
    if (sharing) return;
    setSharing(true);
    const url = buildPostUrl(post.id);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${post.author.name} on SOCIALY`,
          text: post.caption ? post.caption.slice(0, 120) : 'View this post on SOCIALY',
          url,
        });
        toastInfo('Post shared');
      } else {
        await navigator.clipboard.writeText(url);
        toastSuccess('Link copied', 'The post link is on your clipboard.');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      toastError('Could not share post', 'Copy the address from your browser and try again.');
    } finally {
      setSharing(false);
    }
  };

  const submitReport = async () => {
    setReporting(true);
    try {
      await postsService.reportPost(post.id, reportReason);
      setReportOpen(false);
      toastSuccess('Report submitted', 'Our moderation team will review this post.');
    } catch (error) {
      toastError('Could not submit report', getErrorMessage(error));
    } finally {
      setReporting(false);
    }
  };

  const deletePost = async () => {
    setDeleting(true);
    try {
      await postsService.deletePost(post.id);
      setDeleteOpen(false);
      toastSuccess('Post deleted');
      onDeleted?.();
    } catch (error) {
      toastError('Could not delete post', getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  };

  const handleCommentAdded = () => {
    onChange({ ...post, commentsCount: post.commentsCount + 1 });
  };

  const handleCommentRemoved = () => {
    onChange({ ...post, commentsCount: Math.max(0, post.commentsCount - 1) });
  };

  return (
    <article
      className={cn(
        'surface-card overflow-hidden transition-all duration-300 hover:border-brand/25 hover:shadow-lift',
        className,
      )}
    >
      <header className="flex items-center gap-3.5 px-4 py-4 sm:px-5">
        <Link
          to={`/profile/${post.author.username}`}
          aria-label={`View ${post.author.name}`}
          className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          <Avatar src={post.author.avatarUrl} name={post.author.name} size="md" ring />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link
              to={`/profile/${post.author.username}`}
              className="truncate text-[13px] font-semibold text-ink hover:underline"
            >
              {post.author.name}
            </Link>
            {post.author.isVerified && (
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-accent" aria-label="Verified account" />
            )}
            {post.author.isPrivate && <Badge variant="outline">Private</Badge>}
          </div>
          <p className="truncate text-[11px] text-muted">
            @{post.author.username} · {timeAgo(post.createdAt)}
          </p>
        </div>
        <Dropdown
          label="Post options"
          trigger={<MoreHorizontal className="h-5 w-5 text-muted" />}
          className="[&>button]:h-9 [&>button]:w-9"
        >
          <DropdownItem onClick={() => void sharePost()}>
            <Link2 className="h-4 w-4" /> Copy link
          </DropdownItem>
          <DropdownItem onClick={() => navigate(`/post/${post.id}`)}>
            <ImageIcon className="h-4 w-4" /> Open post
          </DropdownItem>
          {!isOwner && (
            <DropdownItem onClick={() => setReportOpen(true)}>
              <Flag className="h-4 w-4" /> Report post
            </DropdownItem>
          )}
          {isOwner && (
            <DropdownItem danger onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" /> Delete post
            </DropdownItem>
          )}
        </Dropdown>
      </header>

      <div className="mx-2.5 overflow-hidden rounded-[1.25rem] border border-line/60 bg-surface sm:mx-3">
        <PostMediaCarousel
          media={post.media}
          poster={post.cover?.url}
          active={active}
          autoPlay={autoPlayVideo}
          shouldLoad={shouldLoad}
        />
      </div>

      <div className="px-4 pb-4 pt-3 sm:px-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => void toggleLike()}
              disabled={liking}
              aria-pressed={post.isLiked}
              aria-label={post.isLiked ? 'Unlike post' : 'Like post'}
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-brand/[0.07] disabled:opacity-60',
                post.isLiked ? 'text-brand' : 'text-muted hover:text-ink',
              )}
            >
              <Heart
                className={cn(
                  'h-[23px] w-[23px] transition-transform',
                  post.isLiked && 'fill-current',
                  liking && 'animate-pulse',
                )}
                strokeWidth={1.9}
              />
            </button>
            <button
              type="button"
              onClick={() => setCommentsOpen((current) => !current)}
              aria-expanded={commentsOpen}
              aria-label="Toggle comments"
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-brand/[0.07] hover:text-ink"
            >
              <MessageCircle className="h-[22px] w-[22px]" strokeWidth={1.8} />
            </button>
            <button
              type="button"
              onClick={() => setDmShareOpen(true)}
              aria-label="Share post in a message"
              className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-brand/[0.07] hover:text-ink disabled:opacity-60"
            >
              <Send className="h-[22px] w-[22px]" strokeWidth={1.8} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => void toggleSave()}
            disabled={saving}
            aria-pressed={post.isSaved}
            aria-label={post.isSaved ? 'Remove from saved' : 'Save post'}
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-accent/[0.08] disabled:opacity-60',
              post.isSaved ? 'text-accent' : 'text-muted hover:text-ink',
            )}
          >
            <Bookmark
              className={cn('h-[22px] w-[22px]', post.isSaved && 'fill-current', saving && 'animate-pulse')}
              strokeWidth={1.9}
            />
          </button>
        </div>

        <p className="mt-1 text-[13px] font-semibold text-ink">
          {compactNumber(post.likesCount)} {post.likesCount === 1 ? 'like' : 'likes'}
        </p>

        {post.caption && (
          <div className="mt-1.5 text-[13px] leading-relaxed text-ink/90">
            <Link
              to={`/profile/${post.author.username}`}
              className="mr-1.5 font-semibold text-ink hover:underline"
            >
              {post.author.username}
            </Link>
            <span className={cn('whitespace-pre-wrap break-words', !expanded && isLongCaption && 'line-clamp-3')}>
              {renderCaption(post.caption)}
            </span>
            {isLongCaption && (
              <button
                type="button"
                onClick={() => setExpanded((current) => !current)}
                className="ml-1 text-[12px] font-semibold text-muted hover:text-ink"
              >
                {expanded ? 'less' : 'more'}
              </button>
            )}
          </div>
        )}

        {post.commentsCount > 0 && !commentsOpen && (
          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            className="mt-1.5 text-[12px] font-semibold text-muted transition-colors hover:text-ink"
          >
            View all {compactNumber(post.commentsCount)} comments
          </button>
        )}

        {post.commentsPreview && post.commentsPreview.length > 0 && !commentsOpen && (
          <ul className="mt-2 space-y-1">
            {post.commentsPreview.slice(0, 2).map((comment) => (
              <li key={comment.id} className="truncate text-[12px] text-ink/80">
                <Link
                  to={`/profile/${comment.author.username}`}
                  className="font-bold text-ink hover:underline"
                >
                  {comment.author.username}
                </Link>{' '}
                {comment.text}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-2 text-[10px] font-medium uppercase tracking-[0.1em] text-muted/80">
          {timeAgo(post.createdAt)}
        </p>
      </div>

      {commentsOpen && (
        <CommentSection
          postId={post.id}
          onCommentAdded={handleCommentAdded}
          onCommentRemoved={handleCommentRemoved}
          onClose={() => setCommentsOpen(false)}
        />
      )}

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report post"
        description="Tell us what is wrong with this post. Reports are confidential."
        size="sm"
      >
        <label htmlFor="report-reason" className="field-label">
          Reason
        </label>
        <select
          id="report-reason"
          value={reportReason}
          onChange={(event) => setReportReason(event.target.value)}
          className="field-base h-12"
        >
          {reportReasons.map((reason) => (
            <option key={reason} value={reason}>
              {reason}
            </option>
          ))}
        </select>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setReportOpen(false)} disabled={reporting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void submitReport()} loading={reporting}>
            Submit report
          </Button>
        </div>
      </Modal>

      <SharePostModal open={dmShareOpen} post={post} onClose={() => setDmShareOpen(false)} />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void deletePost()}
        title="Delete this post?"
        description="This removes the post from your profile, feeds and saved collections. This action cannot be undone."
        confirmLabel="Delete post"
        loading={deleting}
        danger
      />
    </article>
  );
}
