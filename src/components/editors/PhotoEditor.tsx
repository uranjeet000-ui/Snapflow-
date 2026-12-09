import React, { useMemo, useRef, useState } from 'react';
import { Download, Music, RotateCcw, Send, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AudiusMusicModal } from './AudiusMusicModal';
import {
  renderStudioArtwork,
  STUDIO_ARTWORKS,
  type ArtworkKey,
} from '../../utils/studioArt';

interface PhotoPreset {
  id: string;
  label: string;
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  vignette: number;
}

const PHOTO_PRESETS: PhotoPreset[] = [
  { id: 'natural', label: 'Natural', brightness: 100, contrast: 100, saturate: 100, warmth: 0, vignette: 15 },
  { id: 'jaipur', label: 'Warm Jaipur', brightness: 104, contrast: 112, saturate: 122, warmth: 18, vignette: 28 },
  { id: 'monsoon', label: 'Monsoon Teal', brightness: 96, contrast: 118, saturate: 92, warmth: 4, vignette: 35 },
  { id: 'mono', label: 'Classic B&W', brightness: 102, contrast: 128, saturate: 0, warmth: 0, vignette: 32 },
  { id: 'matte', label: 'Editorial Matte', brightness: 106, contrast: 92, saturate: 88, warmth: 12, vignette: 20 },
];

export function PhotoEditor() {
  const { openPublishModal, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedArt, setSelectedArt] = useState<ArtworkKey>('jaipur_sunset');
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState('jaipur');

  const [brightness, setBrightness] = useState(104);
  const [contrast, setContrast] = useState(112);
  const [saturate, setSaturate] = useState(122);
  const [warmth, setWarmth] = useState(18);
  const [vignette, setVignette] = useState(28);
  const [stampText, setStampText] = useState('');
  const [audiusSong, setAudiusSong] = useState<{ title: string; artist: string; streamUrl: string } | null>(null);
  const [musicModalOpen, setMusicModalOpen] = useState(false);

  const sourceUrl = useMemo(() => {
    if (customImageUrl) return customImageUrl;
    return renderStudioArtwork(selectedArt, 720, 960);
  }, [customImageUrl, selectedArt]);

  const filterCss = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${warmth}%)`;

  const applyPreset = (preset: PhotoPreset) => {
    setActivePreset(preset.id);
    setBrightness(preset.brightness);
    setContrast(preset.contrast);
    setSaturate(preset.saturate);
    setWarmth(preset.warmth);
    setVignette(preset.vignette);
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const renderFinalPhoto = async (): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const w = 720;
        const h = 960;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceUrl);
          return;
        }

        // Cover-fit crop
        const srcRatio = img.width / img.height;
        const dstRatio = w / h;
        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;
        if (srcRatio > dstRatio) {
          sw = img.height * dstRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / dstRatio;
          sy = (img.height - sh) / 2;
        }

        ctx.filter = filterCss;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
        ctx.filter = 'none';

        // Vignette overlay
        if (vignette > 0) {
          const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.85);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, vignette / 100)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }

        // Optional clean photo stamp
        if (stampText.trim()) {
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.font = '600 28px "Bricolage Grotesque", sans-serif';
          ctx.textAlign = 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.65)';
          ctx.shadowBlur = 12;
          ctx.fillText(stampText.trim().slice(0, 48), w / 2, h - 54);
        }

        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => resolve(sourceUrl);
      img.src = sourceUrl;
    });
  };

  const handleDownload = async () => {
    const dataUrl = await renderFinalPhoto();
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `snapflow-photo-${Date.now()}.jpg`;
    link.click();
    showToast('Photo saved to device');
  };

  const handlePostToFeed = async () => {
    const dataUrl = await renderFinalPhoto();
    openPublishModal({
      mediaType: 'photo',
      mediaUrl: dataUrl,
      editorSource: 'photo',
      defaultCaption: stampText.trim()
        ? `${stampText.trim()} — edited in SnapFlow Photo Editor.`
        : 'Fresh color grade from SnapFlow Photo Editor.',
      audioTitle: audiusSong ? audiusSong.title : 'Original Silence',
      audioMood: 'none',
      motionPreset: 'none',
      filterCss: 'none',
      audioUrl: audiusSong ? audiusSong.streamUrl : undefined,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
      {/* Live Canvas Preview */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 flex flex-col items-center gap-4">
        <div className="relative w-full max-w-[380px] aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800">
          <img
            src={sourceUrl || undefined}
            alt="Photo editor preview"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            style={{ filter: filterCss }}
          />
          {vignette > 0 && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: `radial-gradient(circle, rgba(0,0,0,0) 42%, rgba(0,0,0,${Math.min(
                  0.85,
                  vignette / 100
                )}) 100%)`,
              }}
            />
          )}
          {stampText.trim() && (
            <div className="pointer-events-none absolute bottom-6 inset-x-4 text-center font-display text-lg font-semibold text-white drop-shadow-md">
              {stampText}
            </div>
          )}
        </div>

        {/* Source Artwork Picker + Upload */}
        <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            Upload Photo
          </button>
          {STUDIO_ARTWORKS.map((art) => (
            <button
              key={art.key}
              type="button"
              onClick={() => {
                setCustomImageUrl(null);
                setSelectedArt(art.key);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !customImageUrl && selectedArt === art.key
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {art.title}
            </button>
          ))}
        </div>
      </div>

      {/* Controls & Export / Post to App Feed Panel */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-100">Color & Tone</h2>
          <button
            type="button"
            onClick={() => applyPreset(PHOTO_PRESETS[0])}
            className="text-xs text-zinc-400 hover:text-zinc-100 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        {/* Preset Strip */}
        <div className="flex flex-wrap gap-2">
          {PHOTO_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activePreset === preset.id
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Sliders */}
        <div className="space-y-4">
          {[
            { label: 'Exposure', val: brightness, set: setBrightness, min: 60, max: 145, unit: '%' },
            { label: 'Contrast', val: contrast, set: setContrast, min: 60, max: 160, unit: '%' },
            { label: 'Saturation', val: saturate, set: setSaturate, min: 0, max: 180, unit: '%' },
            { label: 'Warmth', val: warmth, set: setWarmth, min: 0, max: 60, unit: '%' },
            { label: 'Vignette', val: vignette, set: setVignette, min: 0, max: 75, unit: '%' },
          ].map((ctrl) => (
            <div key={ctrl.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 font-medium">{ctrl.label}</span>
                <span className="font-mono tabular-nums text-zinc-400">
                  {ctrl.val}
                  {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={ctrl.val}
                onChange={(e) => {
                  setActivePreset('custom');
                  ctrl.set(Number(e.target.value));
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          ))}
        </div>

        {/* Text Stamp */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-zinc-300">Caption Stamp (Optional)</label>
          <input
            type="text"
            maxLength={48}
            value={stampText}
            onChange={(e) => setStampText(e.target.value)}
            placeholder="e.g., Jaipur · 6:15 PM"
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/70"
          />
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
            onClick={() => void handleDownload()}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Save Photo to Device
          </button>
        </div>
      </div>

      <AudiusMusicModal
        isOpen={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        onSelectSong={(title, artist, streamUrl) => {
          setAudiusSong({ title, artist, streamUrl });
        }}
      />
    </div>
  );
}
