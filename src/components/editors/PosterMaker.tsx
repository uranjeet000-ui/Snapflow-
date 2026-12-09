import React, { useEffect, useRef, useState } from 'react';
import { Download, Music, Send, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AudiusMusicModal } from './AudiusMusicModal';
import {
  renderStudioArtwork,
  STUDIO_ARTWORKS,
  type ArtworkKey,
} from '../../utils/studioArt';

type PosterTemplate = 'concert' | 'exhibition' | 'quote';

const ACCENT_PALETTES = [
  { id: 'amber', label: 'Amber', hex: '#f59e0b' },
  { id: 'ivory', label: 'Ivory', hex: '#f4f4f5' },
  { id: 'coral', label: 'Coral', hex: '#fb7185' },
  { id: 'sky', label: 'Sky', hex: '#38bdf8' },
];

export function PosterMaker() {
  const { openPublishModal, showToast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [template, setTemplate] = useState<PosterTemplate>('concert');
  const [selectedArt, setSelectedArt] = useState<ArtworkKey>('indie_concert');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);

  const [kicker, setKicker] = useState('LIVE SESSIONS · VOL. 04');
  const [headline, setHeadline] = useState('ACOUSTIC LOFT NIGHT');
  const [subheadline, setSubheadline] = useState('An intimate evening of indie folk & original stories');
  const [footerLine, setFooterLine] = useState('SATURDAY 14 DEC · 7:30 PM · BANDRA STUDIO');
  const [accentHex, setAccentHex] = useState('#f59e0b');
  const [audiusSong, setAudiusSong] = useState<{ title: string; artist: string; streamUrl: string } | null>(null);
  const [musicModalOpen, setMusicModalOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 720;
    const h = 960;
    canvas.width = w;
    canvas.height = h;

    const bgSource = customBgUrl || renderStudioArtwork(selectedArt, w, h);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      // Cover-fit background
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
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

      // Editorial contrast scrim
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      if (template === 'exhibition') {
        scrim.addColorStop(0, 'rgba(9,9,11,0.72)');
        scrim.addColorStop(0.5, 'rgba(9,9,11,0.22)');
        scrim.addColorStop(1, 'rgba(9,9,11,0.88)');
      } else {
        scrim.addColorStop(0, 'rgba(9,9,11,0.58)');
        scrim.addColorStop(0.45, 'rgba(9,9,11,0.25)');
        scrim.addColorStop(1, 'rgba(9,9,11,0.92)');
      }
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      // Crisp inner hairline frame
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, w - 72, h - 72);

      // Helper for wrapped lines
      const drawWrappedText = (
        text: string,
        x: number,
        startY: number,
        maxWidth: number,
        lineHeight: number,
        align: CanvasTextAlign
      ) => {
        ctx.textAlign = align;
        const words = text.split(/\s+/);
        let line = '';
        let y = startY;
        for (let i = 0; i < words.length; i++) {
          const testLine = line ? `${line} ${words[i]}` : words[i];
          if (ctx.measureText(testLine).width > maxWidth && line) {
            ctx.fillText(line, x, y);
            line = words[i];
            y += lineHeight;
          } else {
            line = testLine;
          }
        }
        if (line) ctx.fillText(line, x, y);
        return y;
      };

      // Top kicker
      ctx.fillStyle = accentHex;
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.textAlign = template === 'exhibition' ? 'left' : 'center';
      ctx.fillText(
        kicker.slice(0, 44),
        template === 'exhibition' ? 72 : w / 2,
        104
      );

      // Main headline
      ctx.fillStyle = '#fafafa';
      ctx.font =
        template === 'quote'
          ? '600 54px "Bricolage Grotesque", sans-serif'
          : '700 66px "Bricolage Grotesque", sans-serif';
      const headY = template === 'concert' ? 620 : template === 'quote' ? 430 : 210;
      const align: CanvasTextAlign = template === 'exhibition' ? 'left' : 'center';
      const xPos = template === 'exhibition' ? 72 : w / 2;
      const lastY = drawWrappedText(headline.slice(0, 48), xPos, headY, w - 144, 74, align);

      // Subheadline
      ctx.fillStyle = 'rgba(244,244,245,0.82)';
      ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
      drawWrappedText(subheadline.slice(0, 90), xPos, lastY + 46, w - 160, 34, align);

      // Bottom hairline + venue/date footer
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(72, h - 122);
      ctx.lineTo(w - 72, h - 122);
      ctx.stroke();

      ctx.fillStyle = '#e4e4e7';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(footerLine.slice(0, 56), w / 2, h - 82);
    };
    img.src = bgSource;
  }, [template, selectedArt, customBgUrl, kicker, headline, subheadline, footerLine, accentHex]);

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCustomBgUrl(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const exportPosterDataUrl = (): string => {
    const canvas = canvasRef.current;
    if (!canvas) return renderStudioArtwork(selectedArt, 720, 960);
    return canvas.toDataURL('image/jpeg', 0.88);
  };

  const handleDownload = () => {
    const url = exportPosterDataUrl();
    const link = document.createElement('a');
    link.href = url;
    link.download = `snapflow-poster-${Date.now()}.jpg`;
    link.click();
    showToast('Poster saved to device');
  };

  const handlePostToFeed = () => {
    const url = exportPosterDataUrl();
    openPublishModal({
      mediaType: 'poster',
      mediaUrl: url,
      editorSource: 'poster',
      defaultCaption: `${headline} — ${footerLine}`,
      audioTitle: audiusSong ? audiusSong.title : 'Warm Strings · Indie Loop',
      audioMood: 'indie',
      motionPreset: 'none',
      filterCss: 'none',
      audioUrl: audiusSong ? audiusSong.streamUrl : undefined,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
      {/* Live Poster Canvas */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 sm:p-6 flex flex-col items-center gap-4">
        <div className="w-full max-w-[380px] aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-800">
          <canvas ref={canvasRef} className="w-full h-full object-contain block" />
        </div>

        <div className="w-full flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadBg}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            Custom Backdrop
          </button>
          {STUDIO_ARTWORKS.map((art) => (
            <button
              key={art.key}
              type="button"
              onClick={() => {
                setCustomBgUrl(null);
                setSelectedArt(art.key);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !customBgUrl && selectedArt === art.key
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              {art.title}
            </button>
          ))}
        </div>
      </div>

      {/* Poster Controls & Export / Post to App Feed */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-5 space-y-5">
        <h2 className="text-base font-semibold text-zinc-100">Poster Typography & Layout</h2>

        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'concert', label: 'Concert' },
              { id: 'exhibition', label: 'Exhibition' },
              { id: 'quote', label: 'Editorial' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTemplate(t.id)}
              className={`py-2 px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                template === t.id
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'bg-zinc-950 border border-zinc-800 text-zinc-300 hover:border-zinc-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Kicker Line</label>
            <input
              type="text"
              maxLength={44}
              value={kicker}
              onChange={(e) => setKicker(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Headline</label>
            <input
              type="text"
              maxLength={48}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Subheadline</label>
            <textarea
              rows={2}
              maxLength={90}
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500/70 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Date & Venue</label>
            <input
              type="text"
              maxLength={56}
              value={footerLine}
              onChange={(e) => setFooterLine(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500/70"
            />
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-300">Accent Ink</span>
          <div className="flex items-center gap-2">
            {ACCENT_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setAccentHex(p.hex)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
                  accentHex === p.hex
                    ? 'bg-zinc-800 border-zinc-500 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: p.hex }}
                  aria-hidden="true"
                />
                {p.label}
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

        {/* Export / Save Section with "Post to App Feed" */}
        <div className="pt-4 border-t border-zinc-800/80 space-y-2.5">
          <button
            type="button"
            onClick={handlePostToFeed}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Post to App Feed
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-700 text-zinc-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Poster PNG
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
