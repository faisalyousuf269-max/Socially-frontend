import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PostCard } from '@/components/post/PostCard';
import { PostSkeleton } from '@/components/ui/Skeletons';
import { ErrorState } from '@/components/ui/ErrorState';
import { Button } from '@/components/ui/Button';
import { postsService } from '@/services/posts.service';
import { realtimeService } from '@/services/realtime.service';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getErrorMessage } from '@/utils/api-error';
import type { Post } from '@/types/post';

export default function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useDocumentTitle(post ? `Post by @${post.author.username}` : 'Post');

  useEffect(() => {
    if (!postId) return;
    realtimeService.setActivePost(postId);
    return () => realtimeService.setActivePost(null);
  }, [postId]);

  useEffect(() => {
    if (!postId) {
      setError('No post was specified.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);

    postsService
      .getPost(postId)
      .then((result) => {
        if (active) setPost(result);
      })
      .catch((caught) => {
        if (active) {
          setPost(null);
          setError(getErrorMessage(caught));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [postId, reloadKey]);

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(-1)}
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        className="mb-4"
      >
        Back
      </Button>

      {loading ? (
        <PostSkeleton />
      ) : error || !post ? (
        <ErrorState
          title="Post unavailable"
          message={error ?? 'This post could not be loaded.'}
          onRetry={() => setReloadKey((current) => current + 1)}
        />
      ) : (
        <PostCard
          post={post}
          onChange={setPost}
          onDeleted={() => navigate('/home', { replace: true })}
          defaultCommentsOpen
        />
      )}
    </div>
  );
}
