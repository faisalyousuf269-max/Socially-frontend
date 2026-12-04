import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, Heart, Images, MessageCircle, Play } from 'lucide-react';
import { compactNumber, formatDuration } from '@/utils/format';
import { cn } from '@/utils/cn';
import type { Post } from '@/types/post';

interface ExploreGridProps {
  posts: Post[];
  ariaLabel?: string;
}

function thumbnailFor(post: Post) {
  const media = post.media[0];
  return (
    post.thumbnailUrl ||
    post.cover?.thumbnailUrl ||
    post.cover?.url ||
    media?.thumbnailUrl ||
    (media?.type === 'image' ? media.url : undefined)
  );
}

function ExploreTile({ post, featured }: { post: Post; featured: boolean }) {
  const [failed, setFailed] = useState(false);
  const isReel = post.isReel === true || post.kind === 'reel';
  const media = post.media[0];
  const isVideo = media?.type === 'video';
  const src = thumbnailFor(post);
  const duration = post.media.find((item) => item.type === 'video')?.duration;
  const target = isReel ? `/reels/${post.id}` : `/post/${post.id}`;
  const label = isReel
    ? `Play reel by ${post.author.username}`
    : `View post by ${post.author.username}`;

  return (
    <Link
      to={target}
      aria-label={label}
      className={cn(
        'group relative block overflow-hidden rounded-lg bg-line/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 sm:rounded-xl',
        featured ? 'aspect-square sm:aspect-auto sm:h-full' : 'aspect-square',
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={media?.alt ?? (post.caption.slice(0, 100) || 'Explore post')}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted">
          {isReel || isVideo ? (
            <Play className="h-7 w-7" />
          ) : (
            <Images className="h-6 w-6" />
          )}
        </div>
      )}

      {isReel && (
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-black/50 px-1.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
          <Clapperboard className="h-3.5 w-3.5" />
          Reel
        </span>
      )}

      {!isReel && isVideo && (
        <span className="absolute left-2 top-2 rounded-md bg-black/45 p-1 text-white backdrop-blur">
          <Play className="h-3.5 w-3.5 fill-current" />
          <span className="sr-only">Video post</span>
        </span>
      )}

      {post.media.length > 1 && (
        <span className="absolute right-2 top-2 rounded-md bg-black/45 p-1 text-white backdrop-blur">
          <Images className="h-3.5 w-3.5" />
          <span className="sr-only">Carousel with {post.media.length} items</span>
        </span>
      )}

      {typeof duration === 'number' && duration > 0 && (
        <span className="absolute bottom-2 left-2 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-bold text-white backdrop-blur">
          {formatDuration(duration)}
        </span>
      )}

      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/75 via-black/15 to-transparent p-3 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="text-[11px] font-bold">@{post.author.username}</span>
        {post.caption && (
          <span className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/80">
            {post.caption}
          </span>
        )}
        <span className="mt-2 flex items-center gap-4 text-xs font-bold">
          <span className="inline-flex items-center gap-1.5">
            <Heart className="h-4 w-4 fill-current" /> {compactNumber(post.likesCount)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="h-4 w-4 fill-current" /> {compactNumber(post.commentsCount)}
          </span>
        </span>
      </div>
    </Link>
  );
}

export function ExploreGrid({ posts, ariaLabel = 'Explore posts' }: ExploreGridProps) {
  const allowFeatured = posts.length >= 6;

  return (
    <div
      className="grid grid-flow-row-dense grid-cols-2 gap-1 sm:grid-cols-3 sm:gap-2"
      role="list"
      aria-label={ariaLabel}
    >
      {posts.map((post, index) => {
        const featured = allowFeatured && index % 10 === 1;
        return (
          <div
            key={post.id}
            role="listitem"
            className={cn('min-h-0', featured && 'sm:col-span-2 sm:row-span-2')}
          >
            <ExploreTile post={post} featured={featured} />
          </div>
        );
      })}
    </div>
  );
}
