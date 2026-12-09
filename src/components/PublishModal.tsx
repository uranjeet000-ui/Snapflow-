/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, Crop, Filter, Hash, Music, Send, Sparkles, Type, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { POPULAR_HASHTAGS } from '../utils/hashtagUtils';
import { getCloudinaryVideoUrl } from '../utils/cloudinary';
import { AudiusMusicModal } from './editors/AudiusMusicModal';

const PHOTO_FILTERS = [
  { id: 'normal', label: 'Normal', css: 'none' },
  { id: 'cinema', label: 'Cinema Warm', css: 'contrast(1.1) saturate(1.14) sepia(0.1)' },
  { id: 'vibrant', label: 'Vibrant', css: 'brightness(1.05) contrast(1.15) saturate(1.3)' },
  { id: 'mono', label: 'Grayscale', css: 'grayscale(1) contrast(1.2)' },
  { id: 'warm', label: 'Warm Glow', css: 'brightness(1.05) sepia(0.35) contrast(1.05)' },
];

export function PublishModal() {
  const { publishDraft, closePublishModal, startBackgroundUpload, user, signInWithGoogle, authBusy } =
    useApp();
  const [caption, setCaption] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Editing state
  const [activeTool, setActiveTool] = useState<'none' | 'music' | 'filters' | 'text' | 'crop'>('none');
  const [selectedFilterId, setSelectedFilterId] = useState('cinema');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [warmth, setWarmth] = useState(0);
  const [textOverlay, setTextOverlay] = useState('');
  const [cropMode, setCropMode] = useState<'original' | '1:1' | '9:16' | '4:5'>('original');

  // Music state
  const [audioTitle, setAudioTitle] = useState('Original Audio');
  const [audioArtist, setAudioArtist] = useState('Independent Artist');
  const [audioUrl, setAudioUrl] = useState<string | undefined>(undefined);
  const [musicModalOpen, setMusicModalOpen] = useState(false);

  useEffect(() => {
    if (publishDraft) {
      setCaption(publishDraft.defaultCaption || '');
      setAudioTitle(publishDraft.audioTitle || 'Original Audio');
      setAudioArtist(publishDraft.audioArtist || 'Independent Artist');
      setAudioUrl(publishDraft.audioUrl);
      if (publishDraft.filterCss && publishDraft.filterCss !== 'none') {
        // match filter if possible
      }
      if (publishDraft.textOverlay) {
        setTextOverlay(publishDraft.textOverlay);
      }
    }
  }, [publishDraft]);

  const filterCss = useMemo(() => {
    const preset = PHOTO_FILTERS.find((f) => f.id === selectedFilterId)?.css || 'none';
    if (selectedFilterId !== 'normal') {
      return `${preset} brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale}%) sepia(${warmth}%)`;
    }
    return `brightness(${brightness}%) contrast(${contrast}%) grayscale(${grayscale}%) sepia(${warmth}%)`;
  }, [selectedFilterId, brightness, contrast, grayscale, warmth]);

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

  const isReel = publishDraft.mediaType === 'reel';

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    // Update publishDraft with current edited filterCss, audioTitle, audioArtist, audioUrl, textOverlay before upload
    publishDraft.filterCss = filterCss;
    publishDraft.audioTitle = audioTitle;
    publishDraft.audioArtist = audioArtist;
    publishDraft.audioUrl = audioUrl;
    publishDraft.textOverlay = textOverlay;
    void startBackgroundUpload(caption);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-4 overflow-y-auto"
      onClick={closePublishModal}
    >
      <div
        className="w-full sm:max-w-xl bg-zinc-900 border-t sm:border border-zinc-800 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[95vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-zinc-700 rounded-full mx-auto mt-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-base font-bold text-zinc-100">
                {isReel ? 'Reel Studio & Editor' : 'Post Studio & Editor'}
              </h3>
              <p className="text-xs text-zinc-400">
                Add music, filters, text overlays and publish to feed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closePublishModal}
            aria-label="Close publish sheet"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Add Music Button (Clearly Visible Requirement #2 & #3) */}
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

        <form onSubmit={handlePublish} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Preview & Full Editing Toolbar (Requirement #1) */}
          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
            <div className={`relative rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800 shrink-0 ${
              isReel ? 'w-full max-w-[240px] aspect-[9/16]' : 'w-full max-w-[280px] aspect-[3/4]'
            }`}>
              {publishDraft.videoBlobUrl ? (
                <video
                  src={getCloudinaryVideoUrl(publishDraft.videoBlobUrl)}
                  poster={publishDraft.mediaUrl && !publishDraft.mediaUrl.startsWith('data:video') ? publishDraft.mediaUrl : undefined}
                  muted
                  autoPlay
                  loop
                  playsInline
                  crossOrigin="anonymous"
                  className="w-full h-full object-cover"
                  style={{ filter: filterCss }}
                />
              ) : (
                <img
                  src={publishDraft.mediaUrl || undefined}
                  alt="Preview before publishing"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{ filter: filterCss }}
                />
              )}

              {textOverlay.trim() && (
                <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center pointer-events-none">
                  <span className="font-display text-base font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] px-3 py-1 rounded-xl bg-black/40 backdrop-blur-sm">
                    {textOverlay}
                  </span>
                </div>
              )}

              <div className="absolute bottom-2 inset-x-2 bg-black/60 backdrop-blur-md rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] text-white">
                <Music className="w-3 h-3 text-amber-400 shrink-0" />
                <span className="truncate">{audioTitle}</span>
              </div>
            </div>

            {/* Editing Toolbar & Options */}
            <div className="flex-1 w-full space-y-4">
              {/* Toolbar Buttons */}
              <div className="grid grid-cols-4 gap-2">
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
                      className={`py-2 px-2 rounded-xl text-xs font-semibold flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-zinc-950 font-bold shadow-lg shadow-amber-500/20'
                          : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Tool Panel */}
              {activeTool === 'music' && (
                <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2.5 animate-in fade-in">
                  <div className="text-xs font-semibold text-amber-400">Background Soundtrack</div>
                  <p className="text-xs text-zinc-400">Choose from millions of independent tracks via Audius API.</p>
                  <button
                    type="button"
                    onClick={() => setMusicModalOpen(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Music className="w-3.5 h-3.5" />
                    Open Audius Library
                  </button>
                </div>
              )}

              {activeTool === 'filters' && (
                <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-3 animate-in fade-in">
                  <div className="text-xs font-semibold text-amber-400">Color Grading & Filters</div>
                  <div className="flex flex-wrap gap-1.5">
                    {PHOTO_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSelectedFilterId(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                          selectedFilterId === f.id
                            ? 'bg-amber-500 text-zinc-950 font-bold'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1 border-t border-zinc-800">
                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Brightness</span>
                      <span>{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={150}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />

                    <div className="flex justify-between text-[11px] text-zinc-400">
                      <span>Contrast</span>
                      <span>{contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={160}
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {activeTool === 'text' && (
                <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2 animate-in fade-in">
                  <label className="block text-xs font-semibold text-amber-400">Draggable Text Overlay</label>
                  <input
                    type="text"
                    maxLength={50}
                    value={textOverlay}
                    onChange={(e) => setTextOverlay(e.target.value)}
                    placeholder="Type overlay text..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
                  />
                  <p className="text-[10px] text-zinc-500">Text appears centered on image/video preview.</p>
                </div>
              )}

              {activeTool === 'crop' && (
                <div className="p-3.5 bg-zinc-950 border border-zinc-800 rounded-2xl space-y-2 animate-in fade-in">
                  <div className="text-xs font-semibold text-amber-400">Crop & Aspect Ratio</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['original', '1:1', '9:16', '4:5'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setCropMode(mode)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-medium cursor-pointer ${
                          cropMode === mode
                            ? 'bg-amber-500 text-zinc-950 font-bold'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white'
                        }`}
                      >
                        {mode === 'original' ? 'Original' : mode}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Caption Input */}
              <div className="space-y-1.5 relative">
                <label htmlFor="publish-caption" className="block text-xs font-medium text-zinc-300">
                  Caption &amp; Hashtags (#)
                </label>
                <textarea
                  id="publish-caption"
                  ref={textareaRef}
                  rows={3}
                  maxLength={500}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write a caption or type # for popular hashtags..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500 resize-none font-sans"
                />

                {/* Hashtag Auto-Suggestions Dropdown */}
                {filteredHashtags.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-zinc-950 border border-amber-500/40 rounded-xl shadow-xl p-2 max-h-36 overflow-y-auto space-y-1">
                    <div className="flex items-center gap-1.5 px-2 py-1 text-[10px] uppercase font-mono text-amber-400 tracking-wider">
                      <Hash className="w-3 h-3" /> Popular Hashtags (Click to insert)
                    </div>
                    {filteredHashtags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => handleSelectHashtag(tag)}
                        className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-200 hover:bg-amber-500/15 hover:text-amber-450 transition-colors flex items-center justify-between cursor-pointer"
                      >
                        <span>{tag}</span>
                        <span className="text-[10px] text-zinc-500">Insert</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {!user && (
            <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-3">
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

          {/* Bottom Add Music Button (Requirement #2) */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setMusicModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-zinc-300 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Music className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="truncate">Soundtrack: {audioTitle} ({audioArtist})</span>
              </span>
              <span className="text-amber-400 shrink-0 text-xs">Change Music →</span>
            </button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={closePublishModal}
              className="px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shadow-lg shadow-amber-500/25"
            >
              <Send className="w-4 h-4" />
              {user ? 'Publish Live to Feed' : 'Post to Feed'}
            </button>
          </div>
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
