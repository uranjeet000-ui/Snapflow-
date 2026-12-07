import { useEffect, useState } from 'react';

interface SplashScreen3DProps {
  onComplete: () => void;
}

export function SplashScreen3D({ onComplete }: SplashScreen3DProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, 1850);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 2300);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(onComplete, 220);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] bg-zinc-950 flex flex-col items-center justify-center px-6 overflow-hidden transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Ambient Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-amber-500/12 blur-[110px]"
      />

      {/* 3D Perspective Studio Prism & Shutter Emblem */}
      <div className="snapflow-3d-stage relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center mb-8">
        <div className="snapflow-3d-rig relative w-28 h-28 sm:w-32 sm:h-32">
          {/* Back Depth Frame */}
          <div className="snapflow-layer-back absolute inset-0 rounded-3xl bg-zinc-900/90 border border-amber-500/25 shadow-2xl" />

          {/* Middle Floating Studio Frame */}
          <div className="snapflow-layer-mid absolute inset-2 rounded-2xl bg-gradient-to-br from-zinc-800/95 via-zinc-900 to-zinc-950 border border-amber-400/55 shadow-[0_20px_50px_rgba(0,0,0,0.65)]" />

          {/* Front Aperture Ring & Play Emblem */}
          <div className="snapflow-layer-front absolute inset-0 flex items-center justify-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border-[3px] border-zinc-100/90 bg-zinc-950/60 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <svg
                viewBox="0 0 32 32"
                className="w-7 h-7 sm:w-8 sm:h-8 ml-0.5 text-amber-400"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M10 7.5L25 16L10 24.5V7.5Z" />
              </svg>
            </div>
          </div>

          {/* Orbiting 3D Accent Ring */}
          <div className="snapflow-orbit-ring pointer-events-none absolute -inset-4 rounded-[2rem] border border-amber-500/35" />
        </div>
      </div>

      {/* Brand Wordmark & Requested Tagline */}
      <div className="relative text-center space-y-2.5 snapflow-intro-text">
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-zinc-50">
          SnapFlow
        </h1>
        <p className="text-sm sm:text-base font-medium tracking-[0.18em] text-amber-400">
          Edit, Create &amp; Share
        </p>
      </div>

      {/* Smooth 3D Progress Bar */}
      <div className="mt-8 w-40 h-1 rounded-full bg-zinc-900 overflow-hidden">
        <div className="h-full bg-amber-500 snapflow-intro-progress" />
      </div>

      {/* Instant Skip Button */}
      <button
        type="button"
        onClick={handleSkip}
        className="mt-7 px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
      >
        Enter Studio
      </button>
    </div>
  );
}
