/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Heart, MessageCircle, Mic, MicOff, Radio, Send, Users, Video, VideoOff, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CreatorAvatar } from './CreatorAvatar';

export function LiveStreamModal({ onClose }: { onClose: () => void }) {
  const { currentCreator, showToast } = useApp();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isLiveStarted, setIsLiveStarted] = useState(true);
  const [title, setTitle] = useState(`${currentCreator.displayName}'s Live Broadcast`);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [viewerCount, setViewerCount] = useState(0);
  const [comments, setComments] = useState<Array<{ id: string; user: string; text: string; time: string }>>([
    { id: '1', user: 'priya_m', text: 'Hey everyone! 👋', time: 'Just now' },
    { id: '2', user: 'rahul_99', text: 'Amazing stream quality 🔥', time: 'Just now' },
  ]);
  const [inputText, setInputText] = useState('');

  // Initialize camera preview
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    async function initCamera() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: true,
        });
        activeStream = s;
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
        }
      } catch {
        showToast('Camera or microphone access denied / unavailable.');
      }
    }
    initCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode, showToast]);

  // Live timer & simulated viewer fluctuation once live starts
  useEffect(() => {
    if (!isLiveStarted) return;
    setViewerCount(42);

    const timer = setInterval(() => {
      setSecondsElapsed((p) => p + 1);
    }, 1000);

    const viewerInterval = setInterval(() => {
      setViewerCount((p) => Math.max(10, p + Math.floor(Math.random() * 9) - 4));
    }, 4000);

    // Simulate incoming viewer comments
    const mockCommentInterval = setInterval(() => {
      const names = ['rohan_cuts', 'ananya_f', 'meera_art', 'vikram_k', 'neha_sharma'];
      const phrases = [
        'So cool! ✨',
        'Loving this vibe ❤️',
        'Where are you broadcasting from?',
        'Drop a heart in chat! 💖',
        'Great setup!',
      ];
      const randomUser = names[Math.floor(Math.random() * names.length)];
      const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      setComments((prev) => [
        ...prev.slice(-25),
        {
          id: Math.random().toString(),
          user: randomUser,
          text: randomPhrase,
          time: 'Just now',
        },
      ]);
    }, 5000);

    return () => {
      clearInterval(timer);
      clearInterval(viewerInterval);
      clearInterval(mockCommentInterval);
    };
  }, [isLiveStarted]);

  const handleToggleMute = () => {
    if (!stream) return;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = isMuted;
    });
    setIsMuted(!isMuted);
  };

  const handleToggleVideo = () => {
    if (!stream) return;
    stream.getVideoTracks().forEach((track) => {
      track.enabled = isVideoOff;
    });
    setIsVideoOff(!isVideoOff);
  };

  const handleFlipCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        id: Math.random().toString(),
        user: currentCreator.handle || 'you',
        text: inputText.trim(),
        time: 'Just now',
      },
    ]);
    setInputText('');
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remaining.toString().padStart(2, '0')}`;
  };

  const handleEndLive = () => {
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
    }
    showToast('Live stream ended.');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col justify-between overflow-hidden">
      {/* Video Stream Surface */}
      <div className="absolute inset-0 bg-zinc-950 flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          {...{ 'webkit-playsinline': 'true' } as any}
          muted
          crossOrigin="anonymous"
          className="w-full h-full object-cover transform -scale-x-100"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85 pointer-events-none" />
      </div>

      {/* Top Header Controls */}
      <div className="relative z-20 p-4 sm:p-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {isLiveStarted ? (
            <div className="flex items-center gap-2 bg-rose-600/90 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg animate-pulse">
              <span className="w-2 h-2 rounded-full bg-white" />
              LIVE {formatTime(secondsElapsed)}
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-zinc-900/80 border border-zinc-700 text-amber-400 px-3 py-1.5 rounded-full text-xs font-bold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Live Studio Setup
            </div>
          )}

          {isLiveStarted && (
            <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md text-zinc-200 px-3 py-1.5 rounded-full text-xs font-semibold border border-zinc-800">
              <Users className="w-3.5 h-3.5 text-amber-400" />
              {viewerCount} viewers
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleEndLive}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors shadow-lg cursor-pointer"
        >
          End Live
        </button>
      </div>

      {/* Center Setup Overlay (Before starting live) */}
      {!isLiveStarted && (
        <div className="relative z-20 max-w-md mx-auto my-auto p-6 bg-zinc-950/85 backdrop-blur-md border border-zinc-800 rounded-3xl space-y-5 text-center shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 text-rose-500 flex items-center justify-center border border-rose-500/30">
            <Radio className="w-7 h-7 animate-pulse" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-zinc-100">Go Live on SnapFlow</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Broadcast in real time to followers and community members.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1 text-left">
              Broadcast Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="button"
            onClick={() => setIsLiveStarted(true)}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-sm font-bold shadow-xl shadow-rose-600/25 transition-transform active:scale-95 cursor-pointer"
          >
            Start Live Video Now 🔴
          </button>
        </div>
      )}

      {/* Active Broadcast Comments & Controls Overlay */}
      {isLiveStarted && (
        <div className="relative z-20 p-4 sm:p-6 space-y-4">
          {/* Live Comments Stream */}
          <div className="max-h-56 overflow-y-auto no-scrollbar space-y-2.5 mask-image-gradient">
            {comments.map((c) => (
              <div
                key={c.id}
                className="inline-flex flex-col bg-black/50 backdrop-blur-md border border-white/10 px-3.5 py-2 rounded-2xl max-w-[85%] text-left"
              >
                <div className="text-[11px] font-bold text-amber-400">@{c.user}</div>
                <div className="text-xs text-zinc-100 leading-snug">{c.text}</div>
              </div>
            ))}
          </div>

          {/* Bottom Action Bar & Chat Input */}
          <div className="flex items-center gap-3">
            <form onSubmit={handleSendComment} className="flex-1 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-zinc-800 rounded-2xl p-1.5 px-3">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Say something to viewers..."
                className="w-full bg-transparent text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send comment"
                className="p-2 rounded-xl bg-amber-500 text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label="Toggle Mute"
              className={`p-3 rounded-2xl backdrop-blur-md border transition-colors cursor-pointer ${
                isMuted ? 'bg-rose-600 border-rose-500 text-white' : 'bg-black/60 border-zinc-800 text-zinc-200 hover:bg-zinc-800'
              }`}
            >
              {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleFlipCamera}
              aria-label="Flip Camera"
              className="p-3 rounded-2xl bg-black/60 backdrop-blur-md border border-zinc-800 text-zinc-200 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
