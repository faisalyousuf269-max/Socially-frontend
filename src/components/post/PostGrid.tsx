import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Images, MessageCircle, Play } from 'lucide-react';
import { compactNumber } from '@/utils/format';
import type { Post } from '@/types/post';

interface PostGridProps {
  posts: Post[];
  ariaLabel?: string;
}

function GridItem({ post }: { post: Post }) {
  const [failed, setFailed] = useState(false);
  const firstMedia = post.media[0];
  const isReel = post.isReel === true || post.kind === 'reel';
  const isVideo = firstMedia?.type === 'video';
  const thumbnail =
    post.thumbnailUrl ||
    post.cover?.thumbnailUrl ||
    post.cover?.url ||
    firstMedia?.thumbnailUrl ||
    (firstMedia?.type === 'image' ? firstMedia.url : undefined);

  return (
    <Link
      to={isReel ? `/reels/${post.id}` : `/post/${post.id}`}
      className="group relative block aspect-square overflow-hidden rounded-lg bg-line/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 sm:rounded-xl"
      aria-label={isReel ? `Play reel by ${post.author.username}` : `View post by ${post.author.username}`}
    >
      {thumbnail && !failed ? (
        <img
          src={thumbnail}
          alt={firstMedia?.alt ?? (post.caption.slice(0, 80) || 'Post image')}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted">
          <Images className="h-6 w-6" />
        </div>
      )}

      {post.media.length > 1 && (
        <span className="absolute right-2 top-2 rounded-md bg-black/45 p-1 text-white backdrop-blur">
          <Images className="h-3.5 w-3.5" />
          <span className="sr-only">Carousel with {post.media.length} images</span>
        </span>
      )}

      {isVideo && (
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/45 p-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
          <Play className="h-3.5 w-3.5 fill-current" />
          {isReel ? 'Reel' : <span className="sr-only">Video post</span>}
        </span>
      )}

      <div className="absolute inset-0 flex items-center justify-center gap-5 bg-black/45 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="flex items-center gap-1.5 text-sm font-bold">
          <Heart className="h-5 w-5 fill-current" /> {compactNumber(post.likesCount)}
        </span>
        <span className="flex items-center gap-1.5 text-sm font-bold">
          <MessageCircle className="h-5 w-5 fill-current" /> {compactNumber(post.commentsCount)}
        </span>
      </div>
    </Link>
  );
}

export function PostGrid({ posts, ariaLabel = 'Posts' }: PostGridProps) {
  return (
    <div className="grid grid-cols-3 gap-1 sm:gap-2" role="list" aria-label={ariaLabel}>
      {posts.map((post) => (
        <div key={post.id} role="listitem">
          <GridItem post={post} />
        </div>
      ))}
    </div>
  );
}
