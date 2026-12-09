/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Music, Send, Sparkles, X } from 'lucide-react';
import { AudiusMusicModal } from './AudiusMusicModal';

interface StoryEditorModalProps {
  mediaUrl: string;
  onClose: () => void;
  onPublish: (
    mediaUrl: string,
    audioTitle: string,
    audioUrl: string | undefined,
    filterCss: string,
    textOverlay: string
  ) => Promise<void>;
}

const STORY_FILTERS = [
  { id: 'clean', label: 'Original', css: 'none' },
  { id: 'cinema', label: 'Cinema Warm', css: 'contrast(1.1) saturate(1.14) sepia(0.1)' },
  { id: 'monsoon', label: 'Monsoon Teal', css: 'contrast(1.18) brightness(0.96) saturate(0.92)' },
  { id: 'noir', label: 'Film Noir', css: 'grayscale(1) contrast(1.25)' },
];

export function StoryEditorModal({ mediaUrl, onClose, onPublish }: StoryEditorModalProps) {
  const [filterId, setFilterId] = useState('cinema');
  const [textOverlay, setTextOverlay] = useState('');
  const [audioTitle, setAudioTitle] = useState('Original Story Audio');
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const activeFilter = STORY_FILTERS.find((f) => f.id === filterId) || STORY_FILTERS[0];
  const isVideo = mediaUrl.startsWith('data:video') || mediaUrl.includes('.mp4') || mediaUrl.includes('video');

  const handlePublishClick = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      await onPublish(mediaUrl, audioTitle, audioUrl, activeFilter.css, textOverlay);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-zinc-100">Story Studio & Music</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close story editor"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePublishClick} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Preview Canvas */}
          <div className="relative w-full aspect-[9/16] max-h-[340px] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center">
            {isVideo ? (
              <video
                src={mediaUrl}
                autoPlay
                playsInline
                loop
                muted
                crossOrigin="anonymous"
                className="w-full h-full object-cover"
                style={{ filter: activeFilter.css }}
              />
            ) : (
              <img
                src={mediaUrl}
                alt="Story preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                style={{ filter: activeFilter.css }}
              />
            )}

            {textOverlay.trim() && (
              <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center pointer-events-none">
                <span className="font-display text-lg font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] px-3 py-1.5 rounded-xl bg-black/35 backdrop-blur-sm">
                  {textOverlay}
                </span>
              </div>
            )}

            <div className="absolute bottom-3 inset-x-3 bg-black/60 backdrop-blur-md rounded-xl px-3 py-2 flex items-center gap-2 text-xs text-white">
              <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{audioTitle}</span>
            </div>
          </div>

          {/* Add Music Button */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">Background Soundtrack (Audius API)</span>
            <button
              type="button"
              onClick={() => setMusicModalOpen(true)}
              className="w-full py-3 px-4 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-zinc-100 text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Music className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">{audioTitle}</span>
              </span>
              <span className="text-xs text-amber-400 shrink-0">Browse Music →</span>
            </button>
          </div>

          {/* Filter Selection */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-300">Color Grade</span>
            <div className="grid grid-cols-2 gap-2">
              {STORY_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilterId(f.id)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    filterId === f.id
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Text Overlay */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-300">Text Overlay (Optional)</label>
            <input
              type="text"
              maxLength={50}
              value={textOverlay}
              onChange={(e) => setTextOverlay(e.target.value)}
              placeholder="e.g., Sunset vibes in Bandra..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Publish Button */}
          <button
            type="submit"
            disabled={publishing}
            className="w-full py-3.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {publishing ? 'Publishing Story...' : 'Publish 24h Story'}
          </button>
        </form>
      </div>

      <AudiusMusicModal
        isOpen={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        onSelectSong={(title, streamUrl) => {
          setAudioTitle(title);
          setAudioUrl(streamUrl);
        }}
      />
    </div>
  );
}
