import React, { useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatRelativeTime } from '../data/demoData';
import { subscribePostComments } from '../services/socialService';
import type { FeedPost, PostComment } from '../types';
import { CreatorAvatar } from './CreatorAvatar';
import { UserAvatarButton } from './UserAvatarButton';

interface CommentsDrawerProps {
  post: FeedPost | null;
  onClose: () => void;
}

export function CommentsDrawer({ post, onClose }: CommentsDrawerProps) {
  const { localCommentsByPost, submitComment, openCreatorProfile, currentCreator } = useApp();
  const [cloudComments, setCloudComments] = useState<PostComment[]>([]);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!post) return;
    const isCloudPost = !post.isDemo && !post.isLocal;
    if (!isCloudPost) {
      setCloudComments([]);
      return;
    }
    const unsub = subscribePostComments(post.id, (items) => {
      setCloudComments(items);
    });
    return unsub;
  }, [post]);

  if (!post) return null;

  const isCloudPost = !post.isDemo && !post.isLocal;
  const comments = isCloudPost ? cloudComments : localCommentsByPost[post.id] || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    try {
      await submitComment(post, text);
      setText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:items-center lg:justify-center bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full lg:max-w-lg bg-zinc-900 border-t lg:border border-zinc-800 rounded-t-3xl lg:rounded-2xl max-h-[82vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="lg:hidden w-10 h-1.5 bg-zinc-700 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80">
          <div>
            <h3 className="text-base font-semibold text-zinc-100">Comments</h3>
            <p className="text-xs text-zinc-400 font-mono tabular-nums mt-0.5">
              {comments.length} {comments.length === 1 ? 'reply' : 'replies'} · @{post.authorHandle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {comments.length === 0 ? (
            <div className="py-10 text-center space-y-1">
              <p className="text-sm font-medium text-zinc-300">No comments yet</p>
              <p className="text-xs text-zinc-500">Start the conversation below.</p>
            </div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-3">
                <UserAvatarButton userId={comment.authorId} name={comment.authorName} photoURL={comment.authorPhotoURL} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        openCreatorProfile(comment.authorId);
                      }}
                      className="font-semibold text-zinc-100 hover:text-amber-400 transition-colors truncate cursor-pointer"
                    >
                      {comment.authorName}
                    </button>
                    <span className="text-zinc-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-zinc-500 font-mono tabular-nums shrink-0">
                      {formatRelativeTime(comment.createdAtMs)}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-200 leading-relaxed mt-1 break-words">
                    {comment.text}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-zinc-800/80 bg-zinc-950/70 flex items-center gap-3"
        >
          <CreatorAvatar
            name={currentCreator.displayName}
            photoURL={currentCreator.photoURL}
            size="sm"
          />
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 300))}
            placeholder="Add a comment..."
            maxLength={300}
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/70"
          />
          <button
            type="submit"
            disabled={!text.trim() || submitting}
            aria-label="Send comment"
            className="min-w-[44px] min-h-[44px] px-4 rounded-xl bg-amber-500 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-1.5 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
