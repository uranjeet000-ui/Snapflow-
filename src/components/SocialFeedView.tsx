/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Heart,
  MessageCircle,
  Music,
  Play,
  Share2,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactCount } from '../data/demoData';
import type { FeedPost } from '../types';
import { reelAudioEngine } from '../utils/reelAudio';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';
import { CommentsDrawer } from './CommentsDrawer';
import { HashtagCaption } from '../utils/hashtagUtils';
import { getVideoBlobUrl } from '../utils/videoStorage';

interface ReelCardProps {
  post: FeedPost;
  idx: number;
  activeIndex: number;
  isActive: boolean;
  onOpenComments: (post: FeedPost) => void;
}

function ReelCard({
  post,
  idx,
  activeIndex,
  isActive,
  onOpenComments,
}: ReelCardProps) {
  const {
    currentCreator,
    creatorsMap,
    followingIds,
    toggleFollow,
    openCreatorProfile,
    likedPostIds,
    savedPostIds,
    toggleLike,
    toggleSave,
    deletePost,
    openHashtagExplorer,
    isMuted,
  } = useApp();

  const authorCreator = creatorsMap[post.authorId];
  const authorAvatar =
    authorCreator?.photoURL ||
    post.authorPhotoURL ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';
  const authorName = authorCreator?.displayName || post.authorName || 'Creator';
  const isFollowing = followingIds.has(post.authorId);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string | null>(post.videoBlobUrl || null);
  const [isPaused, setIsPaused] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const lastTapRef = useRef(0);

  const isLiked = likedPostIds.has(post.id);
  const isSaved = savedPostIds.has(post.id);
  const isOwnPost = post.authorId === currentCreator.uid;

  // Retrieve persistent video blob from IndexedDB on mount if videoBlobUrl is missing
  useEffect(() => {
    if (!post.videoBlobUrl && post.mediaType === 'reel') {
      getVideoBlobUrl(post.id).then((url) => {
        if (url) {
          setResolvedVideoUrl(url);
        }
      });
    }
  }, [post.id, post.videoBlobUrl, post.mediaType]);

  // Reset pause state whenever card becomes active
  useEffect(() => {
    if (isActive) {
      setIsPaused(false);
    }
  }, [isActive]);

  const audioElRef = useRef<HTMLAudioElement | null>(null);

  // Sync HTML5 video playback + Web Audio ambient loop or Audius stream
  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = isMuted;
      if (isActive && !isPaused) {
        void vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    }

    if (post.audioUrl) {
      if (!audioElRef.current) {
        const audio = new Audio(post.audioUrl);
        audio.loop = true;
        audio.crossOrigin = 'anonymous';
        audioElRef.current = audio;
      }
      audioElRef.current.muted = isMuted;
      if (isActive && !isPaused) {
        void audioElRef.current.play().catch(() => {});
      } else {
        audioElRef.current.pause();
      }
    } else {
      if (isActive && !isPaused) {
        reelAudioEngine.playMood(post.audioMood, isMuted);
      } else {
        reelAudioEngine.stop();
      }
    }

    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
    };
  }, [isActive, isPaused, post.audioUrl, post.audioMood, isMuted]);

  const motionClass =
    post.motionPreset === 'zoom-in'
      ? 'animate-reel-zoom'
      : post.motionPreset === 'pan-left'
        ? 'animate-reel-pan'
        : post.motionPreset === 'cinematic'
          ? 'animate-reel-cinematic'
          : '';

  const handleStageTap = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      if (!isLiked) {
        void toggleLike(post);
      }
      setHeartBurst(true);
      window.setTimeout(() => setHeartBurst(false), 620);
    } else {
      setIsPaused((prev) => !prev);
    }
    lastTapRef.current = now;
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/?post=${post.id}`;
    const shareText = `Watch ${post.authorName}'s ${post.mediaType} on SnapFlow — Edit, Create & Share!`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'SnapFlow — Edit, Create & Share',
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback
      }
    }
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
    }
  };

  const videoSource = getCloudinaryVideoUrl(
    resolvedVideoUrl ||
      post.videoBlobUrl ||
      (post.mediaUrl.startsWith('data:video') || post.mediaUrl.startsWith('blob:') || post.mediaUrl.endsWith('.mp4')
        ? post.mediaUrl
        : videoError
          ? 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
          : post.mediaUrl)
  );

  return (
    <article className="relative w-full h-full bg-black overflow-hidden select-none">
      {/* Song / Audio Badge */}
      {post.audioTitle && (
        <div className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-xs font-medium text-white max-w-[260px] truncate shadow-lg">
          <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">{post.audioTitle}</span>
        </div>
      )}

      {/* Media Surface with object-contain and black background */}
      <div
        role="button"
        tabIndex={0}
        aria-label={isPaused ? 'Resume playback' : 'Pause playback'}
        onClick={handleStageTap}
        onTouchEnd={handleStageTap}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            setIsPaused((p) => !p);
          }
        }}
        className="absolute inset-0 cursor-pointer overflow-hidden bg-black flex items-center justify-center"
      >
        {post.mediaType === 'reel' ? (
          <video
            ref={videoRef}
            src={videoSource}
            poster={post.mediaUrl && !post.mediaUrl.startsWith('data:video') ? post.mediaUrl : undefined}
            loop
            playsInline
            {...{ 'webkit-playsinline': 'true' } as any}
            crossOrigin="anonymous"
            muted={isMuted}
            onError={() => setVideoError(true)}
            preload={isActive || idx === activeIndex + 1 ? 'auto' : 'metadata'}
            className="w-full h-full object-contain bg-black"
            style={{ filter: post.filterCss }}
          />
        ) : (
          <img
            src={post.mediaUrl}
            alt={post.caption || `Post by ${post.authorName}`}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-contain bg-black will-change-transform ${motionClass} ${
              !isActive || isPaused ? 'reel-paused' : ''
            }`}
            style={{ filter: post.filterCss }}
          />
        )}



        {/* Contrast Scrim at Bottom */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

        {/* Pause / Play Visual Feedback */}
        {isPaused && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md flex items-center justify-center text-white">
              <Play className="w-7 h-7 fill-current ml-0.5" />
            </div>
          </div>
        )}

        {/* Double-Tap Heart Burst */}
        {heartBurst && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <Heart className="w-24 h-24 text-rose-500 fill-rose-500 animate-ping" />
          </div>
        )}
      </div>

      {/* Right-Side Vertical Action Rail: Clean Transparent Icons */}
      <div className="absolute right-3 bottom-20 z-20 flex flex-col items-center gap-4">
        {/* Like */}
        <button
          type="button"
          onClick={() => void toggleLike(post)}
          aria-label={isLiked ? 'Unlike post' : 'Like post'}
          className="flex flex-col items-center gap-1 group cursor-pointer bg-transparent border-0 p-0 text-white"
        >
          <span className="w-11 h-11 flex items-center justify-center transition-transform active:scale-90">
            <Heart className={`w-7 h-7 drop-shadow-md ${isLiked ? 'text-rose-500 fill-rose-500' : 'text-white'}`} />
          </span>
          <span className="text-xs font-mono tabular-nums font-semibold text-white drop-shadow-md">
            {formatCompactCount(post.likesCount)}
          </span>
        </button>

        {/* Comment */}
        <button
          type="button"
          onClick={() => onOpenComments(post)}
          aria-label="Open comments"
          className="flex flex-col items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-white"
        >
          <span className="w-11 h-11 flex items-center justify-center transition-transform active:scale-90">
            <MessageCircle className="w-7 h-7 drop-shadow-md text-white" />
          </span>
          <span className="text-xs font-mono tabular-nums font-semibold text-white drop-shadow-md">
            {formatCompactCount(post.commentsCount)}
          </span>
        </button>

        {/* Save */}
        <button
          type="button"
          onClick={() => toggleSave(post.id)}
          aria-label={isSaved ? 'Remove from saved' : 'Save post'}
          className="flex flex-col items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-white"
        >
          <span className="w-11 h-11 flex items-center justify-center transition-transform active:scale-90">
            <Bookmark className={`w-7 h-7 drop-shadow-md ${isSaved ? 'text-amber-400 fill-amber-400' : 'text-white'}`} />
          </span>
          <span className="text-[11px] font-medium text-white drop-shadow-md">Save</span>
        </button>

        {/* Share */}
        <button
          type="button"
          onClick={handleShare}
          aria-label="Share post"
          className="flex flex-col items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-white"
        >
          <span className="w-11 h-11 flex items-center justify-center transition-transform active:scale-90">
            <Share2 className="w-7 h-7 drop-shadow-md text-white" />
          </span>
          <span className="text-[11px] font-medium text-white drop-shadow-md">Share</span>
        </button>

        {/* Delete (if own post) */}
        {isOwnPost && (
          <button
            type="button"
            onClick={() => void deletePost(post)}
            aria-label="Delete your post"
            className="flex flex-col items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-zinc-300 hover:text-rose-400"
          >
            <span className="w-11 h-11 flex items-center justify-center transition-transform active:scale-90">
              <Trash2 className="w-6 h-6 drop-shadow-md" />
            </span>
            <span className="text-[11px] font-medium text-zinc-300 drop-shadow-md">Delete</span>
          </button>
        )}
      </div>

      {/* Bottom-left Creator Info */}
      <div className="absolute left-4 bottom-4 right-20 z-20 space-y-2 pointer-events-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openCreatorProfile(post.authorId);
            }}
            className="cursor-pointer shrink-0 group focus:outline-none"
            aria-label={`View ${authorName}'s profile`}
          >
            <img
              src={authorAvatar}
              alt={authorName}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border-2 border-white/40 group-hover:border-white shadow-md transition-colors"
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              openCreatorProfile(post.authorId);
            }}
            className="text-left cursor-pointer min-w-0 max-w-[130px] sm:max-w-[170px] focus:outline-none"
            aria-label={`View ${authorName}'s profile`}
          >
            <div className="text-base font-bold text-white drop-shadow-md truncate">
              {authorName}
            </div>
            <div className="text-xs text-zinc-300 font-mono tabular-nums truncate">
              @{post.authorHandle || authorName.toLowerCase().replace(/\s+/g, '')}
            </div>
          </button>

          {!isOwnPost && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void toggleFollow(post.authorId);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-md ${
                isFollowing
                  ? 'border-white/50 bg-black/50 text-white hover:bg-black/70'
                  : 'border-white bg-white/20 backdrop-blur-md text-white hover:bg-white/35'
              }`}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        {/* Caption with Hashtags */}
        {post.caption && (
          <div className="text-sm text-zinc-100 leading-snug drop-shadow-md">
            <div className={isCaptionExpanded ? '' : 'line-clamp-1 inline'}>
              <HashtagCaption caption={post.caption} onHashtagClick={(tag) => openHashtagExplorer(tag)} />
            </div>
            {post.caption.length > 35 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCaptionExpanded((prev) => !prev);
                }}
                className="text-xs font-semibold text-amber-400 ml-1.5 inline-block hover:underline cursor-pointer bg-transparent border-0 p-0"
              >
                {isCaptionExpanded ? '...less' : '...more'}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export function SocialFeedView() {
  const { posts, focusedPostId, setActiveTab } = useApp();

  const [activeIndex, setActiveIndex] = useState(0);
  const [commentPost, setCommentPost] = useState<FeedPost | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const filteredPosts = posts;

  // Jump to focused post if navigated from Home or Profile
  useEffect(() => {
    if (!focusedPostId) return;
    const idx = posts.findIndex((p) => p.id === focusedPostId);
    if (idx >= 0) {
      setActiveIndex(idx);
      window.setTimeout(() => {
        const container = scrollContainerRef.current;
        if (container) {
          container.scrollTo({ top: idx * container.clientHeight, behavior: 'smooth' });
        }
      }, 60);
    }
  }, [focusedPostId, posts]);

  // Stop ambient audio on unmount
  useEffect(() => {
    return () => {
      reelAudioEngine.stop();
    };
  }, []);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container || container.clientHeight === 0) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== activeIndex && idx >= 0 && idx < filteredPosts.length) {
      setActiveIndex(idx);
    }
  };

  const scrollToReel = (nextIdx: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const clamped = Math.max(0, Math.min(filteredPosts.length - 1, nextIdx));
    setActiveIndex(clamped);
    container.scrollTo({ top: clamped * container.clientHeight, behavior: 'smooth' });
  };

  // Keyboard arrow navigation on desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (commentPost) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToReel(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToReel(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="absolute inset-0 w-full h-full bg-black flex flex-col overflow-hidden">
      {/* Top-left Clean White Back Arrow Button to Home */}
      <button
        type="button"
        onClick={() => setActiveTab('home')}
        aria-label="Back to Home"
        className="absolute top-4 left-4 z-30 w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/70 hover:border-white/40 transition-colors shadow-lg cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5 text-white" />
      </button>

      {/* Edge-to-Edge Vertical Snap Reels Container */}
      <div className="relative w-full h-full flex items-center justify-center bg-black">
        {filteredPosts.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-black text-zinc-300 space-y-3">
            <p className="text-base font-semibold text-zinc-100">No posts in feed yet</p>
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar bg-black"
          >
            {filteredPosts.map((post, idx) => {
              const isVisible = Math.abs(idx - activeIndex) <= 3;
              return (
                <div key={post.id} className="w-full h-full snap-start snap-always shrink-0 bg-black">
                  {isVisible ? (
                    <ReelCard
                      post={post}
                      idx={idx}
                      activeIndex={activeIndex}
                      isActive={idx === activeIndex}
                      onOpenComments={setCommentPost}
                    />
                  ) : (
                    <div className="w-full h-full bg-black" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Comments Drawer */}
      <CommentsDrawer post={commentPost} onClose={() => setCommentPost(null)} />
    </div>
  );
}
