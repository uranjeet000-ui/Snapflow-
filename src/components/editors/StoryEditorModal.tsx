/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Crop, Filter, Music, Send, Sparkles, Type, X } from 'lucide-react';
import { AudiusMusicModal } from './AudiusMusicModal';

interface StoryEditorModalProps {
  mediaUrl: string;
  onClose: () => void;
  onPublish: (
    mediaUrl: string,
    audioTitle: string,
    audioArtist: string,
    audioUrl: string | undefined,
    filterCss: string,
    textOverlay: string
  ) => Promise<void>;
}

const STORY_FILTERS = [
  { id: 'normal', label: 'Normal', css: 'none' },
  { id: 'cinema', label: 'Cinema Warm', css: 'contrast(1.1) saturate(1.14) sepia(0.1)' },
  { id: 'monsoon', label: 'Monsoon Teal', css: 'contrast(1.18) brightness(0.96) saturate(0.92)' },
  { id: 'mono', label: 'Film Noir', css: 'grayscale(1) contrast(1.25)' },
  { id: 'warm', label: 'Warm Glow', css: 'brightness(1.05) sepia(0.35) contrast(1.05)' },
];

export function StoryEditorModal({ mediaUrl, onClose, onPublish }: StoryEditorModalProps) {
  const [activeTool, setActiveTool] = useState<'none' | 'music' | 'filters' | 'text' | 'crop'>('none');
  const [filterId, setFilterId] = useState('cinema');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [warmth, setWarmth] = useState(0);
  const [textOverlay, setTextOverlay] = useState('');
  const [cropMode, setCropMode] = useState<'9:16' | '1:1'>('9:16');

  const [audioTitle, setAudioTitle] = useState('Original Story Audio');
  const [audioArtist, setAudioArtist] = useState('Independent Artist');
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const filterCss = useMemo(() => {
    const preset = STORY_FILTERS.find((f) => f.id === filterId)?.css || 'none';
    if (filterId !== 'normal') {
      return `${preset} brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale}%) sepia(${warmth}%)`;
    }
    return `brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale}%) sepia(${warmth}%)`;
  }, [filterId, brightness, contrast, grayscale, warmth]);

  const isVideo = mediaUrl.startsWith('data:video') || mediaUrl.includes('.mp4') || mediaUrl.includes('video');

  const handlePublishClick = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    try {
      await onPublish(mediaUrl, audioTitle, audioArtist, audioUrl, filterCss, textOverlay);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-zinc-100">Story Studio &amp; Music</h3>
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

        {/* Top Add Music Button (Requirement #2 & #3) */}
        <div className="px-5 pt-4">
          <button
            type="button"
            onClick={() => setMusicModalOpen(true)}
            className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-zinc-950 to-zinc-950 border border-amber-500/40 hover:border-amber-500 text-zinc-100 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer shadow-lg"
          >
            <span className="flex items-center gap-2 truncate">
              <div className="w-7 h-7 rounded-lg bg-amber-500 text-zinc-950 flex items-center justify-center shrink-0">
                <Music className="w-4 h-4" />
              </div>
              <div className="text-left truncate">
                <div className="font-bold text-amber-400 truncate">{audioTitle}</div>
                <div className="text-[10px] text-zinc-400 truncate">Artist: {audioArtist} (Audius Music)</div>
              </div>
            </span>
            <span className="text-xs font-bold text-amber-400 shrink-0 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/30">
              {audioUrl ? 'Change Music' : 'Add Music +'}
            </span>
          </button>
        </div>

        <form onSubmit={handlePublishClick} className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Preview & Full Editing Toolbar (Requirement #1) */}
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative w-full max-w-[210px] aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
              {isVideo ? (
                <video
                  src={mediaUrl}
                  autoPlay
                  playsInline
                  loop
                  muted
                  crossOrigin="anonymous"
                  className="w-full h-full object-cover"
                  style={{ filter: filterCss }}
                />
              ) : (
                <img
                  src={mediaUrl}
                  alt="Story preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{ filter: filterCss }}
                />
              )}

              {textOverlay.trim() && (
                <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center pointer-events-none">
                  <span className="font-display text-sm font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] px-3 py-1.5 rounded-xl bg-black/40 backdrop-blur-sm">
                    {textOverlay}
                  </span>
                </div>
              )}

              <div className="absolute bottom-2 inset-x-2 bg-black/60 backdrop-blur-md rounded-xl px-2 py-1 flex items-center gap-1.5 text-[10px] text-white">
                <Music className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{audioTitle}</span>
              </div>
            </div>

            {/* Editing Toolbar & Controls */}
            <div className="flex-1 w-full space-y-3">
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { id: 'music', label: 'Music', icon: Music },
                  { id: 'filters', label: 'Filters', icon: Filter },
                  { id: 'text', label: 'Add Text', icon: Type },
                  { id: 'crop', label: 'Crop/Trim', icon: Crop },
                ].map((tool) => {
                  const Icon = tool.icon;
                  const active = activeTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTool(active ? 'none' : (tool.id as any))}
                      className={`py-2 px-1 rounded-xl text-[11px] font-semibold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-zinc-950 font-bold shadow-lg shadow-amber-500/20'
                          : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>

              {activeTool === 'music' && (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2">
                  <div className="text-xs font-semibold text-amber-400">Background Soundtrack</div>
                  <button
                    type="button"
                    onClick={() => setMusicModalOpen(true)}
                    className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Music className="w-3 h-3" />
                    Open Audius Music Library
                  </button>
                </div>
              )}

              {activeTool === 'filters' && (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2.5">
                  <div className="text-xs font-semibold text-amber-400">Story Filters</div>
                  <div className="flex flex-wrap gap-1">
                    {STORY_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterId(f.id)}
                        className={`px-2 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                          filterId === f.id
                            ? 'bg-amber-500 text-zinc-950 font-bold'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeTool === 'text' && (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-1.5">
                  <label className="block text-xs font-semibold text-amber-400">Text Overlay</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="Add story text..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
                  />
                </div>
              )}

              {activeTool === 'crop' && (
                <div className="p-3 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-1.5">
                  <div className="text-xs font-semibold text-amber-400">Story Aspect Ratio</div>
                  <div className="flex gap-2">
                    {(['9:16', '1:1'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCropMode(m)}
                        className={`py-1 px-3 rounded-xl text-xs font-medium cursor-pointer ${
                          cropMode === m ? 'bg-amber-500 text-zinc-950 font-bold' : 'bg-zinc-900 border border-zinc-800 text-zinc-300'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Text Overlay quick input */}
              <div className="space-y-1">
                <label className="block text-xs font-medium text-zinc-300">Quick Text Overlay</label>
                <input
                  type="text"
                  maxLength={50}
                  value={textOverlay}
                  onChange={(e) => setTextOverlay(e.target.value)}
                  placeholder="e.g., Sunset vibes in Bandra..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Bottom Add Music Button (Requirement #2) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setMusicModalOpen(true)}
              className="w-full py-2 px-3 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-zinc-300 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">Soundtrack: {audioTitle} ({audioArtist})</span>
              </span>
              <span className="text-amber-400 shrink-0 text-xs">Change Music →</span>
            </button>
          </div>

          {/* Publish Button */}
          <button
            type="submit"
            disabled={publishing}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shadow-lg shadow-amber-500/25"
          >
            <Send className="w-4 h-4" />
            {publishing ? 'Publishing Story...' : 'Publish 24h Story'}
          </button>
        </form>
      </div>

      <AudiusMusicModal
        isOpen={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        onSelectSong={(title, artist, streamUrl) => {
          setAudioTitle(title);
          setAudioArtist(artist);
          setAudioUrl(streamUrl);
        }}
      />
    </div>
  );
}
