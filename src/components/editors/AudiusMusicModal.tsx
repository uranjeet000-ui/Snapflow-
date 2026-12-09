/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Music, Pause, Play, Search, X } from 'lucide-react';
import { fetchTrendingTracks, getAudiusStreamUrl, searchAudiusTracks, type AudiusTrack } from '../../utils/audius';

interface AudiusMusicModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSong: (title: string, artist: string, streamUrl: string) => void;
}

export function AudiusMusicModal({ isOpen, onClose, onSelectSong }: AudiusMusicModalProps) {
  const [query, setQuery] = useState('');
  const [tracks, setTracks] = useState<AudiusTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingTrackId(null);
      return;
    }
    setLoading(true);
    fetchTrendingTracks()
      .then((res) => {
        setTracks(res);
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await searchAudiusTracks(query);
      setTracks(res);
    } finally {
      setLoading(false);
    }
  };

  const togglePreview = (track: AudiusTrack) => {
    const streamUrl = getAudiusStreamUrl(track.id);
    if (playingTrackId === track.id) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingTrackId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(streamUrl);
      audio.crossOrigin = 'anonymous';
      audio.play().catch(() => {});
      audio.onended = () => setPlayingTrackId(null);
      audioRef.current = audio;
      setPlayingTrackId(track.id);
    }
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleSelect = (track: AudiusTrack) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    const streamUrl = getAudiusStreamUrl(track.id);
    const title = track.title;
    const artist = track.user?.name || 'Independent Artist';
    onSelectSong(title, artist, streamUrl);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-zinc-100">Audius Music Library</h3>
              <p className="text-xs text-zinc-400">Free independent music powered by Audius API</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close music picker"
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 border-b border-zinc-800/80 bg-zinc-950/50">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tracks, artists, genres..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Search
            </button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-zinc-400 space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
              <p className="text-sm">Fetching tracks from Audius API...</p>
            </div>
          ) : tracks.length === 0 ? (
            <div className="py-16 text-center text-zinc-400 space-y-2">
              <p className="text-sm font-semibold text-zinc-200">No tracks found</p>
              <p className="text-xs">Try searching for another keyword or browse trending.</p>
            </div>
          ) : (
            tracks.map((track) => {
              const artworkUrl = track.artwork?.['480x480'] || track.artwork?.['150x150'];
              const isPlaying = playingTrackId === track.id;

              return (
                <div
                  key={track.id}
                  className="group flex items-center justify-between p-3 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-12 h-12 rounded-xl bg-zinc-900 overflow-hidden shrink-0 border border-zinc-800">
                      {artworkUrl ? (
                        <img
                          src={artworkUrl}
                          alt={track.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-amber-400 bg-amber-500/10">
                          <Music className="w-5 h-5" />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => togglePreview(track)}
                        aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                      >
                        {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                      </button>
                    </div>

                    <div className="min-w-0 pr-2">
                      <h4 className="text-sm font-semibold text-zinc-100 truncate">{track.title}</h4>
                      <p className="text-xs text-zinc-400 truncate">{track.user?.name || 'Independent Artist'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePreview(track)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                        isPlaying ? 'bg-amber-500 text-zinc-950 font-semibold' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isPlaying ? 'Playing' : 'Preview'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelect(track)}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Select
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
