import type { AudioMood } from '../types';

/**
 * Lightweight Web Audio synthesizer for Reels ambient background soundscapes.
 * Ensures Sound On/Off in the Social Reels & Feed produces genuine, pleasant audio
 * even for photo-based or studio-crafted kinetic reels without external MP3 dependencies.
 */
class ReelAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private intervalId: number | null = null;
  private currentMood: AudioMood = 'none';
  private isMuted = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public stop(): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
    this.currentMood = 'none';
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.14, this.ctx.currentTime, 0.08);
    }
    if (muted) {
      this.stop();
    }
  }

  public playMood(mood: AudioMood, muted: boolean): void {
    this.isMuted = muted;
    if (muted || mood === 'none') {
      this.stop();
      return;
    }
    if (this.currentMood === mood && this.activeNodes.length > 0) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.08);
      }
      return;
    }

    this.stop();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.currentMood = mood;
    this.masterGain.gain.setTargetAtTime(0.14, ctx.currentTime, 0.12);

    const chordMap: Record<Exclude<AudioMood, 'none'>, number[][]> = {
      lofi: [
        [220, 261.63, 329.63, 392.0],
        [174.61, 220, 261.63, 329.63],
        [196, 246.94, 293.66, 392.0],
        [164.81, 196, 246.94, 329.63],
      ],
      ambient: [
        [146.83, 220.0, 293.66, 369.99],
        [164.81, 246.94, 329.63, 415.3],
        [130.81, 196.0, 261.63, 329.63],
      ],
      indie: [
        [196.0, 246.94, 293.66, 392.0],
        [220.0, 261.63, 329.63, 440.0],
        [164.81, 246.94, 329.63, 392.0],
        [146.83, 220.0, 293.66, 369.99],
      ],
      monsoon: [
        [130.81, 196.0, 233.08, 293.66],
        [116.54, 174.61, 220.0, 261.63],
        [146.83, 220.0, 261.63, 349.23],
      ],
    };

    const chords = chordMap[mood];
    let step = 0;

    // Soft monsoon rain filter bed for 'monsoon'
    if (mood === 'monsoon') {
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.25;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.7;

      const noiseGain = ctx.createGain();
      noiseGain.gain.value = 0.22;

      whiteNoise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.masterGain);
      whiteNoise.start();
      this.activeNodes.push(whiteNoise, filter, noiseGain);
    }

    const triggerChord = () => {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = mood === 'indie' ? 'triangle' : 'sine';
        osc.frequency.value = freq;

        filter.type = 'lowpass';
        filter.frequency.value = mood === 'ambient' ? 750 : 1200;

        const startAt = now + idx * 0.06;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.18 / notes.length, startAt + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 2.5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        osc.start(startAt);
        osc.stop(startAt + 2.6);
      });
    };

    triggerChord();
    this.intervalId = window.setInterval(triggerChord, 2600);
  }
}

export const reelAudioEngine = new ReelAudioEngine();
