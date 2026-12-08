import { useEffect } from 'react';
import { Clapperboard, Image as ImageIcon, LayoutTemplate } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { StudioTool } from '../types';
import { PhotoEditor } from './editors/PhotoEditor';
import { PosterMaker } from './editors/PosterMaker';
import { VideoEditor } from './editors/VideoEditor';

const STUDIO_TOOLS: { id: StudioTool; label: string; icon: typeof ImageIcon }[] = [
  { id: 'photo', label: 'Photo Editor', icon: ImageIcon },
  { id: 'video', label: 'Video Editor', icon: Clapperboard },
  { id: 'poster', label: 'Poster Maker', icon: LayoutTemplate },
];

export function StudioWorkspace() {
  const { activeStudioTool, openStudioTool } = useApp();

  useEffect(() => {
    const interval = window.setInterval(() => {
      try {
        const progressData = {
          activeStudioTool,
          savedAtMs: Date.now(),
          savedAtIso: new Date().toISOString(),
        };
        localStorage.setItem('snapflow_studio_autosave', JSON.stringify(progressData));
      } catch {
        // Ignore storage quota or disabled localStorage
      }
    }, 30000);

    return () => window.clearInterval(interval);
  }, [activeStudioTool]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-100">Creative Studio</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Choose an editing tool below or switch between them instantly. Every tool includes a direct <strong className="text-zinc-200 font-medium">Post to App Feed</strong> button on export.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-900 border border-zinc-800/80 rounded-xl self-start sm:self-auto">
          {STUDIO_TOOLS.map((tool) => {
            const Icon = tool.icon;
            const active = activeStudioTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => openStudioTool(tool.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tool.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Studio Tool Selection Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => openStudioTool('photo')}
          className={`group p-6 rounded-2xl bg-zinc-900/70 border text-left transition-colors flex flex-col justify-between gap-6 cursor-pointer ${
            activeStudioTool === 'photo' ? 'border-amber-500' : 'border-zinc-800/80 hover:border-amber-500/40'
          }`}
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-zinc-800 text-amber-400 flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                Photo Editor
              </h3>
              <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                Adjust exposure, contrast, warmth, vignette, film grain, and curated LUT grades.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
            Open Photo Editor →
          </span>
        </button>

        <button
          type="button"
          onClick={() => openStudioTool('video')}
          className={`group p-6 rounded-2xl bg-zinc-900/70 border text-left transition-colors flex flex-col justify-between gap-6 cursor-pointer ${
            activeStudioTool === 'video' ? 'border-amber-500' : 'border-zinc-800/80 hover:border-amber-500/40'
          }`}
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-zinc-800 text-amber-400 flex items-center justify-center">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                Video Reel Maker
              </h3>
              <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                Import clips or animate stills with kinetic motion presets, captions, and soundtracks.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
            Open Video Editor →
          </span>
        </button>

        <button
          type="button"
          onClick={() => openStudioTool('poster')}
          className={`group p-6 rounded-2xl bg-zinc-900/70 border text-left transition-colors flex flex-col justify-between gap-6 cursor-pointer ${
            activeStudioTool === 'poster' ? 'border-amber-500' : 'border-zinc-800/80 hover:border-amber-500/40'
          }`}
        >
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-zinc-800 text-amber-400 flex items-center justify-center">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-zinc-100 group-hover:text-amber-300 transition-colors">
                Poster Maker
              </h3>
              <p className="text-sm text-zinc-400 mt-1 leading-relaxed">
                Design editorial event posters, quotes, and gig flyers with custom typography.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
            Open Poster Maker →
          </span>
        </button>
      </div>

      <div className="pt-6 border-t border-zinc-800/80">
        {activeStudioTool === 'photo' && <PhotoEditor />}
        {activeStudioTool === 'video' && <VideoEditor />}
        {activeStudioTool === 'poster' && <PosterMaker />}
      </div>
    </div>
  );
}
