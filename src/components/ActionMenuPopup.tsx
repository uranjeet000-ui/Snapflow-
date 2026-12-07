/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { ArrowLeft, Camera, Clapperboard, Download, Film, Image as ImageIcon, Plus, Radio, Share2, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function ActionMenuPopup({ onClose }: { onClose: () => void }) {
  const { setActiveTab, openPublishModal, postNewStory, showToast, openLiveModal } = useApp();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [viewMode, setViewMode] = useState<'main' | 'directUpload'>('main');
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const postInputRef = useRef<HTMLInputElement | null>(null);
  const reelInputRef = useRef<HTMLInputElement | null>(null);
  const storyInputRef = useRef<HTMLInputElement | null>(null);

  const handleShareApp = async () => {
    const shareTitle = 'SnapFlow — Edit, Create & Share';
    const shareText =
      'Check out SnapFlow — Edit, Create & Share! Edit photos, craft vertical video reels, design posters, and publish directly to the Social Reels & Feed.';
    const shareUrl = window.location.origin;

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        onClose();
        return;
      } catch {
        // Fallback
      }
    }

    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
        showToast('SnapFlow share link copied to clipboard');
        onClose();
        return;
      } catch {
        // ignore
      }
    }
    showToast('Share SnapFlow: Edit, Create & Share');
    onClose();
  };

  const handlePostUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        openPublishModal({
          mediaType: 'photo',
          mediaUrl: reader.result,
          editorSource: 'upload',
          defaultCaption: '',
          audioTitle: 'Original Silence',
          audioMood: 'none',
          motionPreset: 'none',
          filterCss: 'none',
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    onClose();
  };

  const handleReelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('video/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const videoDataUrl = reader.result as string;

        const thumbVideo = document.createElement('video');
        thumbVideo.src = videoDataUrl;
        thumbVideo.muted = true;
        thumbVideo.playsInline = true;
        thumbVideo.currentTime = 0.2;
        thumbVideo.onseeked = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = 540;
            canvas.height = 960;
            const ctx = canvas.getContext('2d');
            let thumbUrl = videoDataUrl;
            if (ctx) {
              ctx.drawImage(thumbVideo, 0, 0, canvas.width, canvas.height);
              thumbUrl = canvas.toDataURL('image/jpeg', 0.85);
            }
            openPublishModal({
              mediaType: 'reel',
              mediaUrl: thumbUrl,
              videoBlobUrl: videoDataUrl,
              editorSource: 'upload',
              defaultCaption: `New video reel on SnapFlow — ${file.name.replace(/\.[^/.]+$/, '')}`,
              audioTitle: 'Original Video Audio',
              audioMood: 'none',
              motionPreset: 'none',
              filterCss: 'none',
            });
            onClose();
          } catch {
            openPublishModal({
              mediaType: 'reel',
              mediaUrl: videoDataUrl,
              videoBlobUrl: videoDataUrl,
              editorSource: 'upload',
              defaultCaption: `New video reel on SnapFlow — ${file.name.replace(/\.[^/.]+$/, '')}`,
              audioTitle: 'Original Video Audio',
              audioMood: 'none',
              motionPreset: 'none',
              filterCss: 'none',
            });
            onClose();
          }
        };
        thumbVideo.onerror = () => {
          openPublishModal({
            mediaType: 'reel',
            mediaUrl: videoDataUrl,
            videoBlobUrl: videoDataUrl,
            editorSource: 'upload',
            defaultCaption: `New video reel on SnapFlow — ${file.name.replace(/\.[^/.]+$/, '')}`,
            audioTitle: 'Original Video Audio',
            audioMood: 'none',
            motionPreset: 'none',
            filterCss: 'none',
          });
          onClose();
        };
        thumbVideo.load();
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const videoDataUrl = reader.result as string;
        openPublishModal({
          mediaType: 'reel',
          mediaUrl: videoDataUrl,
          videoBlobUrl: videoDataUrl,
          editorSource: 'upload',
          defaultCaption: `New video reel on SnapFlow — ${file.name.replace(/\.[^/.]+$/, '')}`,
          audioTitle: 'Original Video Audio',
          audioMood: 'none',
          motionPreset: 'none',
          filterCss: 'none',
        });
        onClose();
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleStoryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await postNewStory(reader.result);
        showToast('Story published successfully!');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
    onClose();
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
      onClose();
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else {
      showToast('Install prompt available when supported by browser.');
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-200"
        onClick={onClose}
      >
        <div
          className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {viewMode === 'main' ? (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-amber-400 rotate-45" />
                  Quick Actions
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2">
                {/* 1. Direct Upload */}
                <button
                  type="button"
                  onClick={() => setViewMode('directUpload')}
                  className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Upload className="w-4 h-4" />
                  </span>
                  <div>
                    <div>Direct Upload</div>
                    <div className="text-xs text-zinc-400 font-normal">Publish posts, reels, stories or go live</div>
                  </div>
                </button>

                {/* 2. Open Full Reels */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('feed');
                    onClose();
                  }}
                  className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Film className="w-4 h-4" />
                  </span>
                  <div>
                    <div>Open Full Reels</div>
                    <div className="text-xs text-zinc-400 font-normal">Browse social vertical reel feed</div>
                  </div>
                </button>

                {/* 3. Share App */}
                <button
                  type="button"
                  onClick={() => void handleShareApp()}
                  className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Share2 className="w-4 h-4" />
                  </span>
                  <div>
                    <div>Share App</div>
                    <div className="text-xs text-zinc-400 font-normal">Share SnapFlow with friends</div>
                  </div>
                </button>

                {/* 4. Install App */}
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => void handleInstallClick()}
                    className="w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                  >
                    <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Download className="w-4 h-4" />
                    </span>
                    <div>
                      <div>Install App</div>
                      <div className="text-xs text-zinc-400 font-normal">Add SnapFlow to home screen</div>
                    </div>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('main')}
                    className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  <span className="text-zinc-600">|</span>
                  <h3 className="text-base font-bold text-zinc-100">Direct Upload</h3>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Hidden file inputs */}
              <input
                ref={postInputRef}
                type="file"
                accept="image/*"
                onChange={handlePostUpload}
                className="hidden"
              />
              <input
                ref={reelInputRef}
                type="file"
                accept="video/*"
                onChange={handleReelUpload}
                className="hidden"
              />
              <input
                ref={storyInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleStoryUpload}
                className="hidden"
              />

              <div className="space-y-2">
                {/* 1. Upload Post */}
                <button
                  type="button"
                  onClick={() => postInputRef.current?.click()}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <ImageIcon className="w-4 h-4" />
                  </span>
                  <div>
                    <div>Upload Post</div>
                    <div className="text-xs text-zinc-400 font-normal">Publish photos or posters to feed</div>
                  </div>
                </button>

                {/* 2. Upload Reel */}
                <button
                  type="button"
                  onClick={() => reelInputRef.current?.click()}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Clapperboard className="w-4 h-4" />
                  </span>
                  <div>
                    <div>Upload Reel</div>
                    <div className="text-xs text-zinc-400 font-normal">Upload short vertical video reel</div>
                  </div>
                </button>

                {/* 3. Upload Story */}
                <button
                  type="button"
                  onClick={() => storyInputRef.current?.click()}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-amber-500/50 text-zinc-100 hover:text-amber-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Camera className="w-4 h-4" />
                  </span>
                  <div>
                    <div>Upload Story</div>
                    <div className="text-xs text-zinc-400 font-normal">Add a 24-hour photo or video story</div>
                  </div>
                </button>

                {/* 4. Go Live */}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openLiveModal();
                  }}
                  className="w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-zinc-950 border border-zinc-800/80 hover:border-rose-500/50 text-zinc-100 hover:text-rose-400 font-semibold text-sm transition-colors text-left cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-500 flex items-center justify-center group-hover:scale-105 transition-transform relative">
                    <Radio className="w-4 h-4" />
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span>Go Live</span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold">LIVE</span>
                    </div>
                    <div className="text-xs text-zinc-400 font-normal">Start a real-time live video broadcast</div>
                  </div>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-zinc-900 border border-zinc-800 p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-100">Install SnapFlow on iOS</h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-sm text-zinc-300 space-y-2 list-decimal list-inside leading-relaxed">
              <li>
                Tap the <strong className="text-zinc-100">Share</strong> button in Safari.
              </li>
              <li>
                Scroll down and tap <strong className="text-zinc-100">Add to Home Screen</strong>.
              </li>
              <li>
                Confirm <strong className="text-zinc-100">SnapFlow</strong> to launch full screen.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => {
                setShowIOSGuide(false);
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
