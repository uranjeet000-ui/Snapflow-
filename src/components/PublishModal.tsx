/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Hash, Send, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { POPULAR_HASHTAGS } from '../utils/hashtagUtils';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';

export function PublishModal() {
  const { publishDraft, closePublishModal, startBackgroundUpload, user, signInWithGoogle, authBusy } =
    useApp();
  const [caption, setCaption] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (publishDraft) {
      setCaption(publishDraft.defaultCaption || '');
    }
  }, [publishDraft]);

  // Active hashtag auto-suggestion filter
  const currentHashtagQuery = useMemo(() => {
    const text = caption;
    const match = text.match(/#([a-zA-Z0-9_]*)$/);
    if (!match) return null;
    return match[1].toLowerCase();
  }, [caption]);

  const filteredHashtags = useMemo(() => {
    if (currentHashtagQuery === null) return [];
    return POPULAR_HASHTAGS.filter((tag) =>
      tag.toLowerCase().includes(`#${currentHashtagQuery}`)
    ).slice(0, 8);
  }, [currentHashtagQuery]);

  const handleSelectHashtag = (tag: string) => {
    const text = caption;
    const lastHashIdx = text.lastIndexOf('#');
    if (lastHashIdx !== -1) {
      const nextText = `${text.substring(0, lastHashIdx)}${tag} `;
      setCaption(nextText);
      if (textareaRef.current) {
        textareaRef.current.focus();
      }
    }
  };

  if (!publishDraft) return null;

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    void startBackgroundUpload(caption);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={closePublishModal}
    >
      <div
        className="w-full sm:max-w-lg bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-zinc-700 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80">
          <div>
            <h3 className="text-base font-semibold text-zinc-100">
              Post to App Feed
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {publishDraft.mediaType === 'reel'
                ? 'Vertical Reel'
                : publishDraft.mediaType === 'poster'
                  ? 'Poster Design'
                  : 'Edited Photo'}{' '}
              · {publishDraft.audioTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={closePublishModal}
            aria-label="Close publish sheet"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4">
          <div className="flex gap-4 items-start">
            <div className="w-24 h-36 rounded-xl overflow-hidden bg-zinc-950 border border-zinc-800 shrink-0">
              {publishDraft.videoBlobUrl ? (
                <video
                  src={getCloudinaryVideoUrl(publishDraft.videoBlobUrl)}
                  poster={publishDraft.mediaUrl && !publishDraft.mediaUrl.startsWith('data:video') ? publishDraft.mediaUrl : undefined}
                  muted
                  autoPlay
                  loop
                  playsInline
                  {...{ 'webkit-playsinline': 'true' } as any}
                  controls
                  crossOrigin="anonymous"
                  preload="metadata"
                  className="w-full h-full object-cover"
                  style={{ filter: publishDraft.filterCss }}
                />
              ) : (
                <img
                  src={publishDraft.mediaUrl || undefined}
                  alt="Preview before publishing"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{ filter: publishDraft.filterCss }}
                />
              )}
            </div>

            <div className="flex-1 space-y-2 relative">
              <label htmlFor="publish-caption" className="block text-xs font-medium text-zinc-300">
                Caption &amp; Hashtags (#)
              </label>
              <textarea
                id="publish-caption"
                ref={textareaRef}
                rows={4}
                maxLength={500}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a caption or type # for popular hashtags..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/70 resize-none font-sans"
              />

              {/* Hashtag Auto-Suggestions Dropdown */}
              {filteredHashtags.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-zinc-950 border border-amber-500/40 rounded-xl shadow-xl p-2 max-h-40 overflow-y-auto space-y-1">
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] uppercase font-mono text-amber-400 tracking-wider">
                    <Hash className="w-3 h-3" /> Popular Hashtags (Click to insert)
                  </div>
                  {filteredHashtags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleSelectHashtag(tag)}
                      className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-200 hover:bg-amber-500/15 hover:text-amber-400 transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span>{tag}</span>
                      <span className="text-[10px] text-zinc-500">Insert</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums">
                <span>Type # for tag suggestions</span>
                <span>{caption.length}/500</span>
              </div>
            </div>
          </div>

          {!user && (
            <div className="p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-3">
              <div className="text-xs text-zinc-300 leading-relaxed">
                Posting in local studio mode. Sign in with Google to publish live to Firebase Cloud.
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signInWithGoogle()}
                className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 text-amber-400" />
                Sign in
              </button>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={closePublishModal}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {user ? 'Publish Live' : 'Post to Feed'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
