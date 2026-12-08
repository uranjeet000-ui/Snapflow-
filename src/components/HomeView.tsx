/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Heart,
  Play,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactCount } from '../data/demoData';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';
import { CreatorAvatar } from './CreatorAvatar';
import { UserAvatarButton } from './UserAvatarButton';
import { StoriesBar } from './StoriesBar';

export function HomeView() {
  const {
    posts,
    allCreators,
    followingIds,
    currentCreator,
    openPostInFeed,
    openCreatorProfile,
    toggleFollow,
  } = useApp();

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 pb-28 space-y-8 overflow-x-hidden">
      {/* Instagram-like Horizontal Stories Bar at top of Home screen */}
      <StoriesBar />

      {/* Section 2: Horizontal Reels Preview Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-100">
            Trending Reels &amp; Feed
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {posts.slice(0, 5).map((post) => (
            <div
              key={post.id}
              className="group relative aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800/80"
            >
              <div
                onClick={() => openPostInFeed(post.id)}
                className="absolute inset-0 w-full h-full text-left cursor-pointer z-0"
              >
                {post.mediaType === 'reel' ? (
                  <video
                    src={getCloudinaryVideoUrl(post.videoBlobUrl || post.mediaUrl)}
                    poster={post.mediaUrl && !post.mediaUrl.startsWith('data:video') ? post.mediaUrl : undefined}
                    preload="metadata"
                    muted
                    playsInline
                    {...{ 'webkit-playsinline': 'true' } as any}
                    loop
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    style={{ filter: post.filterCss }}
                  />
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt={post.caption || post.authorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    style={{ filter: post.filterCss }}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent pointer-events-none" />
              </div>

              {/* Subtle Top Format Label (unboxed text, zero pills) */}
              <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-medium text-zinc-200 drop-shadow">
                <span className="capitalize">{post.mediaType}</span>
                {post.mediaType === 'reel' && <Play className="w-3.5 h-3.5 fill-current" />}
              </div>

              {/* Bottom Creator & Likes */}
              <div className="absolute bottom-3 inset-x-3 space-y-2 z-10">
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatarButton userId={post.authorId} name={post.authorName} photoURL={post.authorPhotoURL} size="xs" />
                  <button
                    type="button"
                    onClick={() => openCreatorProfile(post.authorId)}
                    className="text-xs font-semibold text-white hover:text-amber-300 truncate text-left cursor-pointer"
                  >
                    {post.authorName}
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-300 font-mono tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3 h-3 text-rose-400" />
                    {formatCompactCount(post.likesCount)}
                  </span>
                  <span className="truncate max-w-[110px] font-sans text-zinc-300/90">
                    {post.audioTitle}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: People to Follow */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-zinc-100">People to Follow</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Follow the official SnapFlow account and creator Ranjeet Uikey for updates, announcements, and featured reels.
          </p>
        </div>

        <div className="max-w-md space-y-3">
          {[
            allCreators.find((c) => c.handle.toLowerCase() === 'snapfloww11'),
            allCreators.find((c) => c.handle.toLowerCase() === 'ranjeet.uikey'),
          ]
            .filter(Boolean)
            .map((creator) => {
              if (!creator) return null;
              const isMe = creator.uid === currentCreator.uid;
              const isFollowing = followingIds.has(creator.uid);

              return (
                <div
                  key={creator.uid}
                  className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <UserAvatarButton userId={creator.uid} name={creator.displayName} photoURL={creator.photoURL} size="md" />
                    <button
                      type="button"
                      onClick={() => openCreatorProfile(creator.uid)}
                      className="min-w-0 text-left group cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-zinc-100 group-hover:text-amber-400 truncate">
                        {creator.displayName}
                      </div>
                      <div className="text-xs text-zinc-400 font-mono tabular-nums truncate">
                        @{creator.handle} · {formatCompactCount(creator.followersCount)} followers
                      </div>
                    </button>
                  </div>

                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => void toggleFollow(creator.uid)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isFollowing
                          ? 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
                          : 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          Follow
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
}
