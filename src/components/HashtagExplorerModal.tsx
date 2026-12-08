/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Hash, Heart, Play, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactCount } from '../data/demoData';
import { UserAvatarButton } from './UserAvatarButton';
import { HashtagCaption } from '../utils/hashtagUtils';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';

export function HashtagExplorerModal() {
  const { activeHashtag, closeHashtagExplorer, posts, openPostInFeed, openCreatorProfile } = useApp();

  if (!activeHashtag) return null;

  const normalizedTag = activeHashtag.toLowerCase();
  const matchingPosts = posts.filter((p) => p.caption && p.caption.toLowerCase().includes(normalizedTag));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
      onClick={closeHashtagExplorer}
    >
      <div
        className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-100 font-display">{activeHashtag}</h2>
              <p className="text-xs text-zinc-400 font-mono tabular-nums">
                {matchingPosts.length} {matchingPosts.length === 1 ? 'post' : 'posts'} found
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeHashtagExplorer}
            aria-label="Close hashtag explorer"
            className="w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Posts Grid */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4">
          {matchingPosts.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Hash className="w-10 h-10 text-zinc-600 mx-auto" />
              <p className="text-sm font-medium text-zinc-300">No posts found with {activeHashtag}</p>
              <p className="text-xs text-zinc-500">Be the first to publish a reel or post with this hashtag!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {matchingPosts.map((post) => (
                <div
                  key={post.id}
                  onClick={() => {
                    closeHashtagExplorer();
                    openPostInFeed(post.id);
                  }}
                  className="group bg-zinc-900/60 border border-zinc-800/80 rounded-xl overflow-hidden hover:border-amber-500/50 transition-all cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-[9/16] max-h-64 bg-black overflow-hidden">
                    {post.mediaType === 'reel' ? (
                      <video
                        src={getCloudinaryVideoUrl(post.videoBlobUrl || post.mediaUrl)}
                        poster={post.mediaUrl && !post.mediaUrl.startsWith('data:video') ? post.mediaUrl : undefined}
                        preload="metadata"
                        muted
                        playsInline
                        {...{ 'webkit-playsinline': 'true' } as any}
                        loop
                        controls
                        crossOrigin="anonymous"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        style={{ filter: post.filterCss }}
                      />
                    ) : (
                      <img
                        src={post.mediaUrl}
                        alt={post.caption}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        style={{ filter: post.filterCss }}
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 to-transparent" />
                    {post.mediaType === 'reel' && (
                      <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">
                        <Play className="w-3.5 h-3.5 fill-current text-amber-400" />
                      </div>
                    )}
                    <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs text-white">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Heart className="w-3.5 h-3.5 text-rose-400 fill-current" />
                        {formatCompactCount(post.likesCount)}
                      </span>
                      <span className="text-[10px] text-zinc-300 uppercase font-mono tracking-wider">
                        {post.mediaType}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <UserAvatarButton
                        userId={post.authorId}
                        name={post.authorName}
                        photoURL={post.authorPhotoURL}
                        size="xs"
                      />
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          closeHashtagExplorer();
                          openCreatorProfile(post.authorId);
                        }}
                        className="text-xs font-semibold text-zinc-200 hover:text-amber-400 truncate cursor-pointer"
                      >
                        {post.authorName}
                      </span>
                    </div>
                    <HashtagCaption
                      caption={post.caption}
                      onHashtagClick={(tag) => {
                        // Already in explorer or can switch
                      }}
                      className="text-xs text-zinc-300 line-clamp-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
