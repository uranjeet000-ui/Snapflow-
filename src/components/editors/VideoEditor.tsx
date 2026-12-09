import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Music, Pause, Play, Send, Upload, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { AudioMood, MotionPreset } from '../../types';
import { reelAudioEngine } from '../../utils/reelAudio';
import {
  renderStudioArtwork,
  STUDIO_ARTWORKS,
  type ArtworkKey,
} from '../../utils/studioArt';
import { getCloudinaryVideoUrl } from '../../utils/cloudinary';
import { AudiusMusicModal } from './AudiusMusicModal';

const AUDIO_TRACKS: { mood: AudioMood; title: string }[] = [
  { mood: 'lofi', title: 'Jaipur Dusk · Lo-Fi Sketch' },
  { mood: 'monsoon', title: 'Monsoon Asphalt · Rain Bed' },
  { mood: 'ambient', title: 'Ridge Mist · Ambient Pad' },
  { mood: 'indie', title: 'Warm Strings · Indie Loop' },
  { mood: 'none', title: 'Original / Silent' },
];

const MOTION_PRESETS: { id: MotionPreset; label: string }[] = [
  { id: 'zoom-in', label: 'Slow Zoom' },
  { id: 'pan-left', label: 'Smooth Pan' },
  { id: 'cinematic', label: 'Cinematic Drift' },
  { id: 'none', label: 'Static' },
];

const VIDEO_GRADES = [
  { id: 'clean', label: 'Original', css: 'none' },
  { id: 'cinema', label: 'Cinema Warm', css: 'contrast(1.1) saturate(1.14) sepia(0.1)' },
  { id: 'night', label: 'Monsoon Night', css: 'contrast(1.16) brightness(0.95) saturate(1.06)' },
  { id: 'noir', label: 'Film Noir', css: 'grayscale(1) contrast(1.26)' },
];

export function VideoEditor() {
  const { openPublishModal, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [selectedArt, setSelectedArt] = useState<ArtworkKey>('mumbai_monsoon');
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [uploadedThumbUrl, setUploadedThumbUrl] = useState<string | null>(null);
  const [motionPreset, setMotionPreset] = useState<MotionPreset>('cinematic');
  const [audioMood, setAudioMood] = useState<AudioMood>('monsoon');
  const [gradeId, setGradeId] = useState('cinema');
  const [overlayHeadline, setOverlayHeadline] = useState('Monsoon Nights · 9 PM');
  const [durationSec, setDurationSec] = useState(15);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [audiusSong, setAudiusSong] = useState<{ title: string; artist: string; streamUrl: string } | null>(null);
  const [musicModalOpen, setMusicModalOpen] = useState(false);

  const activeGrade = VIDEO_GRADES.find((g) => g.id === gradeId) || VIDEO_GRADES[0];
  const activeTrack = AUDIO_TRACKS.find((t) => t.mood === audioMood) || AUDIO_TRACKS[0];

  const baseFrameUrl = useMemo(() => {
    if (uploadedThumbUrl) return uploadedThumbUrl;
    return renderStudioArtwork(selectedArt, 720, 1280);
  }, [uploadedThumbUrl, selectedArt]);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = isMuted;
      if (isPlaying) void vid.play().catch(() => {});
      else vid.pause();
      return;
    }
    if (isPlaying) {
      reelAudioEngine.playMood(audioMood, isMuted);
    } else {
      reelAudioEngine.stop();
    }
  }, [isPlaying, isMuted, audioMood, uploadedVideoUrl]);

  useEffect(() => {
    return () => {
      reelAudioEngine.stop();
    };
  }, []);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('video/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const videoDataUrl = reader.result as string;
        setUploadedVideoUrl(videoDataUrl);

        const thumbVideo = document.createElement('video');
        thumbVideo.src = videoDataUrl;
        thumbVideo.muted = true;
        thumbVideo.playsInline = true;
        thumbVideo.preload = 'auto';
        thumbVideo.currentTime = 0.2;
        thumbVideo.onloadeddata = () => {
          thumbVideo.currentTime = 0.2;
        };
        thumbVideo.onseeked = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 540;
            canvas.height = 960;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(thumbVideo, 0, 0, canvas.width, canvas.height);
              setUploadedThumbUrl(canvas.toDataURL('image/jpeg', 0.85));
            }
          } catch {
            // ignore
          }
        };
        thumbVideo.load();
      };
      reader.readAsDataURL(file);
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadedVideoUrl(null);
          setUploadedThumbUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const renderReelCover = async (): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const w = 720;
        const h = 1280;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(baseFrameUrl);
          return;
        }
        ctx.filter = activeGrade.css;
        ctx.drawImage(img, 0, 0, w, h);
        ctx.filter = 'none';

        if (overlayHeadline.trim()) {
          const grad = ctx.createLinearGradient(0, h * 0.4, 0, h * 0.65);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(0.5, 'rgba(0,0,0,0.45)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, h * 0.4, w, h * 0.25);

          ctx.fillStyle = '#ffffff';
          ctx.font = '700 44px "Bricolage Grotesque", sans-serif';
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.7)';
          ctx.shadowBlur = 16;
          ctx.fillText(overlayHeadline.trim().slice(0, 40), w / 2, h * 0.52);
        }

        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.onerror = () => resolve(baseFrameUrl);
      img.src = baseFrameUrl;
    });
  };

  const handleSaveSnapshot = async () => {
    const cover = await renderReelCover();
    const link = document.createElement('a');
    link.href = cover;
    link.download = `snapflow-reel-${Date.now()}.jpg`;
    link.click();
    showToast('Reel cover exported to device');
  };

  const handlePostToFeed = async () => {
    reelAudioEngine.stop();
    const coverUrl = await renderReelCover();
    openPublishModal({
      mediaType: 'reel',
      mediaUrl: coverUrl,
      videoBlobUrl: uploadedVideoUrl || undefined,
      editorSource: 'video',
      defaultCaption: overlayHeadline.trim()
        ? `${overlayHeadline.trim()} — ${durationSec}s reel crafted in SnapFlow Video Editor.`
        : `${durationSec}s vertical reel crafted in SnapFlow Video Editor.`,
      audioTitle: audiusSong ? audiusSong.title : (uploadedVideoUrl ? 'Original Clip Audio' : activeTrack.title),
      audioMood: audiusSong ? 'none' : audioMood,
      motionPreset: uploadedVideoUrl ? 'none' : motionPreset,
      filterCss: activeGrade.css,
      audioUrl: audiusSong ? audiusSong.streamUrl : undefined,
    });
  };

  const motionClass =
    motionPreset === 'zoom-in'
      ? 'animate-reel-zoom'
      : motionPreset === 'pan-left'
        ? 'animate-reel-pan'
        : motionPreset === 'cinematic'
          ? 'animate-reel-cinematic'
          : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
      {/* Vertical 9:16 Reel Stage */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 flex flex-col items-center gap-4">
        <div className="relative w-full max-w-[310px] aspect-[9/16] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800">
          {uploadedVideoUrl ? (
            <video
              ref={videoRef}
              src={getCloudinaryVideoUrl(uploadedVideoUrl)}
              loop
              playsInline
              {...{ 'webkit-playsinline': 'true' } as any}
              controls
              crossOrigin="anonymous"
              preload="metadata"
              muted={isMuted}
              className="w-full h-full object-cover"
              style={{ filter: activeGrade.css }}
            />
          ) : (
            <img
              src={baseFrameUrl || undefined}
              alt="Reel preview"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover will-change-transform ${motionClass} ${
                !isPlaying ? 'reel-paused' : ''
              }`}
              style={{ filter: activeGrade.css }}
            />
          )}

          {overlayHeadline.trim() && (
            <div className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 text-center">
              <p className="font-display text-xl font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                {overlayHeadline}
              </p>
            </div>
          )}

          {/* Top Playback Controls */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? 'Unmute preview' : 'Mute preview'}
              className="min-h-[40px] px-3 rounded-xl bg-black/55 backdrop-blur-md border border-white/15 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
              <span>{isMuted ? 'Muted' : 'Sound On'}</span>
            </button>
          </div>

          {/* Bottom Timeline Bar */}
          <div className="absolute bottom-3 inset-x-3 bg-black/55 backdrop-blur-md rounded-xl px-3 py-2 flex items-center justify-between text-[11px] text-zinc-200 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Music className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate font-sans">{activeTrack.title}</span>
            </span>
            <span className="shrink-0 ml-2">0:{String(durationSec).padStart(2, '0')}</span>
          </div>
        </div>

        {/* Clip / Base Visual Picker */}
        <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,image/*"
            onChange={handleVideoUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            Import Clip / Photo
          </button>
          {STUDIO_ARTWORKS.slice(0, 4).map((art) => (
            <button
              key={art.key}
              type="button"
              onClick={() => {
                setUploadedVideoUrl(null);
                setUploadedThumbUrl(null);
                setSelectedArt(art.key);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !uploadedThumbUrl && selectedArt === art.key
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {art.title}
            </button>
          ))}
        </div>
      </div>

      {/* Reel Controls & Export / Post to App Feed Panel */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 space-y-5">
        <h2 className="text-base font-semibold text-zinc-100">Reel Timeline & Audio</h2>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">On-Screen Title</label>
          <input
            type="text"
            maxLength={40}
            value={overlayHeadline}
            onChange={(e) => setOverlayHeadline(e.target.value)}
            placeholder="Add a title overlay..."
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/70"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-300">Camera Motion</span>
          <div className="grid grid-cols-2 gap-2">
            {MOTION_PRESETS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMotionPreset(m.id)}
                className={`py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  motionPreset === m.id
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-300">Add Music (Audius API)</span>
          <button
            type="button"
            onClick={() => setMusicModalOpen(true)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-amber-500 text-zinc-100 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Music className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">{audiusSong ? audiusSong.title : 'Browse Audius Music Library'}</span>
            </span>
            <span className="text-amber-400 shrink-0">Add Music →</span>
          </button>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-300">Soundtrack Mood</span>
          <div className="space-y-1.5">
            {AUDIO_TRACKS.map((track) => (
              <button
                key={track.mood}
                type="button"
                onClick={() => setAudioMood(track.mood)}
                className={`w-full px-3.5 py-2 rounded-xl text-xs font-medium text-left flex items-center justify-between transition-colors cursor-pointer ${
                  audioMood === track.mood
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                <span>{track.title}</span>
                <Music className="w-3.5 h-3.5 opacity-70" />
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-300">Color Grade</span>
          <div className="flex flex-wrap gap-2">
            {VIDEO_GRADES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGradeId(g.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  gradeId === g.id
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-300 font-medium">Clip Duration</span>
            <span className="font-mono tabular-nums text-zinc-400">{durationSec}s</span>
          </div>
          <input
            type="range"
            min={5}
            max={30}
            value={durationSec}
            onChange={(e) => setDurationSec(Number(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Export / Save Section with "Post to App Feed" */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-2.5">
          <button
            type="button"
            onClick={() => void handlePostToFeed()}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Post to App Feed
          </button>
          <button
            type="button"
            onClick={() => void handleSaveSnapshot()}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export Reel Cover
          </button>
        </div>
      </div>

      <AudiusMusicModal
        isOpen={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        onSelectSong={(title, artist, streamUrl) => {
          setAudiusSong({ title, artist, streamUrl });
          setAudioMood('none');
        }}
      />
    </div>
  );
}
