/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Heart, Music, Send, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CreatorAvatar } from './CreatorAvatar';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';

export function StoryViewerModal() {
  const { stories, activeStoryViewerUserId, openStoryViewer, closeStoryViewer, currentCreator, deleteStory, openCreatorProfile, showToast, isMuted } = useApp();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [liked, setLiked] = useState(false);

  // Get all unique users who have active stories
  const usersWithStories = useMemo(() => {
    const list: string[] = [];
    const seen = new Set<string>();
    stories.forEach((s) => {
      if (!seen.has(s.userId)) {
        seen.add(s.userId);
        list.push(s.userId);
      }
    });
    return list;
  }, [stories]);

  const currentUserIndex = activeStoryViewerUserId ? usersWithStories.indexOf(activeStoryViewerUserId) : -1;
  const userStories = activeStoryViewerUserId ? stories.filter((s) => s.userId === activeStoryViewerUserId) : [];
  const activeStory = userStories[currentIndex] || userStories[0];
  const isOwnStory = activeStory ? activeStory.userId === currentCreator?.uid : false;
  const isVideo = activeStory?.mediaUrl && (activeStory.mediaUrl.startsWith('data:video') || activeStory.mediaUrl.includes('.mp4') || activeStory.mediaUrl.includes('video'));

  const storyAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (activeStory?.audioUrl) {
      if (storyAudioRef.current) {
        storyAudioRef.current.pause();
        storyAudioRef.current = null;
      }
      const audio = new Audio(activeStory.audioUrl);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      audio.muted = isMuted;
      void audio.play().catch(() => {});
      storyAudioRef.current = audio;
    }
    return () => {
      if (storyAudioRef.current) {
        storyAudioRef.current.pause();
        storyAudioRef.current = null;
      }
    };
  }, [activeStory?.id, isMuted]);

  // Reset progress and liked state when story or user changes
  useEffect(() => {
    setProgress(0);
    setLiked(false);
  }, [activeStoryViewerUserId, currentIndex]);

  useEffect(() => {
    if (progress >= 100) {
      const timer = window.setTimeout(() => {
        handleNext();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [progress]);

  useEffect(() => {
    if (!activeStoryViewerUserId || userStories.length === 0) return;
    if (isVideo) return; // Video manages its own progress/completion

    const duration = 5000; // 5 seconds per photo story
    const intervalTime = 50;
    const increment = (intervalTime / duration) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + increment;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [currentIndex, userStories.length, isVideo, activeStoryViewerUserId]);

  const handleNext = () => {
    if (currentIndex < userStories.length - 1) {
      setCurrentIndex((p) => p + 1);
    } else {
      // Move to next user if available
      if (currentUserIndex >= 0 && currentUserIndex < usersWithStories.length - 1) {
        const nextUserId = usersWithStories[currentUserIndex + 1];
        setCurrentIndex(0);
        openStoryViewer(nextUserId);
      } else {
        closeStoryViewer();
      }
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((p) => p - 1);
    } else {
      // Move to previous user if available
      if (currentUserIndex > 0) {
        const prevUserId = usersWithStories[currentUserIndex - 1];
        const prevUserStories = stories.filter((s) => s.userId === prevUserId);
        openStoryViewer(prevUserId);
        setCurrentIndex(Math.max(0, prevUserStories.length - 1));
      }
    }
  };

  if (!activeStoryViewerUserId || userStories.length === 0 || !activeStory) {
    return null;
  }

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    showToast(`Reply sent to @${activeStory.username}!`);
    setReplyText('');
  };

  const handleLikeClick = () => {
    setLiked(!liked);
    if (!liked) {
      showToast(`Liked @${activeStory.username}'s story ❤️`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
      onClick={closeStoryViewer}
    >
      <div
        className="relative w-full sm:max-w-md h-full sm:h-[85vh] bg-zinc-950 sm:rounded-3xl overflow-hidden flex flex-col justify-between shadow-2xl border border-zinc-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress / Header Bar */}
        <div className="absolute inset-x-0 top-0 z-30 p-4 space-y-3 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {userStories.map((st, idx) => (
              <div key={st.id} className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-75"
                  style={{
                    width:
                      idx < currentIndex
                        ? '100%'
                        : idx === currentIndex
                        ? `${progress}%`
                        : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-4 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                openCreatorProfile(activeStory.userId);
                closeStoryViewer();
              }}
              className="flex items-center gap-3 text-left group cursor-pointer"
            >
              <CreatorAvatar name={activeStory.username} photoURL={activeStory.avatar} size="sm" />
              <div>
                <p className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">@{activeStory.username}</p>
                <p className="text-[10px] text-zinc-400 font-mono">
                  {new Date(activeStory.createdAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </button>

            {activeStory.audioTitle && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-xs font-medium text-white max-w-[200px] truncate shadow">
                <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">{activeStory.audioTitle}</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              {isOwnStory && (
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('Delete this story?')) {
                      await deleteStory(activeStory.id);
                      closeStoryViewer();
                    }
                  }}
                  className="p-2 rounded-xl bg-black/40 text-rose-400 hover:bg-black/75 transition-colors cursor-pointer"
                  aria-label="Delete story"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeStoryViewer}
                className="p-2 rounded-xl bg-black/40 text-white hover:bg-black/75 transition-colors cursor-pointer"
                aria-label="Close story viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Media Surface with Dedicated Left/Right Tap Zones */}
        <div className="relative flex-1 flex items-center justify-center bg-black overflow-hidden">
          {isVideo ? (
            <video
              src={getCloudinaryVideoUrl(activeStory.mediaUrl)}
              autoPlay
              playsInline
              {...{ 'webkit-playsinline': 'true' } as any}
              muted={isMuted}
              loop
              controls
              crossOrigin="anonymous"
              preload="metadata"
              onEnded={handleNext}
              className="w-full h-full object-contain cursor-pointer"
            />
          ) : (
            <img
              src={activeStory.mediaUrl || undefined}
              alt="Story media"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain cursor-pointer"
            />
          )}

          {/* Left & Right Tap Navigation Zones */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 z-20 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous story"
          />
          <div
            className="absolute inset-y-0 right-0 w-1/2 z-20 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next story"
          />
        </div>

        {/* Bottom Comment and Like Box (Protected against story tap propagation) */}
        <div
          className="absolute inset-x-0 bottom-0 z-30 p-3 pb-4 bg-gradient-to-t from-black/95 via-black/70 to-transparent flex items-center gap-3"
          onClick={(e) => e.stopPropagation()}
        >
          <form onSubmit={handleReplySubmit} className="flex-1 flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value.slice(0, 200))}
              placeholder={`Reply to @${activeStory.username}...`}
              className="w-full bg-zinc-900/90 border border-zinc-800 text-zinc-100 placeholder:text-zinc-500 text-xs rounded-full px-4 py-2.5 focus:outline-none focus:border-amber-500"
            />
            {replyText.trim() && (
              <button
                type="submit"
                className="p-2.5 rounded-full bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
                aria-label="Send reply"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <button
            type="button"
            onClick={handleLikeClick}
            className={`p-2.5 rounded-full bg-zinc-900/90 border border-zinc-800 transition-colors cursor-pointer shrink-0 ${
              liked ? 'text-rose-500 border-rose-500/50 bg-rose-500/10' : 'text-zinc-300 hover:text-white'
            }`}
            aria-label="Like story"
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
}
