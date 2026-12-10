'use client';

/**
 * Bộ tổng hợp âm thanh cờ gỗ bằng Web Audio API (0 file âm thanh ngoài, độ trễ ~0ms).
 * Tự động im lặng an toàn trên SSR hoặc nếu trình duyệt chặn AudioContext.
 */

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playWoodImpact(
  ctx: AudioContext,
  startTime: number,
  pitchHz: number,
  gainPeak: number,
  durationSec: number,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitchHz, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(45, pitchHz * 0.42), startTime + durationSec);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.01);
}

function playTone(
  ctx: AudioContext,
  startTime: number,
  freqHz: number,
  gainPeak: number,
  durationSec: number,
  type: OscillatorType = 'sine',
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqHz, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.02);
}

export type SoundEffect =
  | 'select'
  | 'move'
  | 'flip'
  | 'capture'
  | 'check'
  | 'victory'
  | 'illegal';

export function playSound(effect: SoundEffect, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  switch (effect) {
    case 'select':
      playWoodImpact(ctx, now, 340, 0.08, 0.045);
      break;

    case 'move':
      playWoodImpact(ctx, now, 220, 0.16, 0.085);
      playWoodImpact(ctx, now + 0.005, 510, 0.05, 0.035);
      break;

    case 'flip':
      playWoodImpact(ctx, now, 240, 0.14, 0.08);
      playTone(ctx, now + 0.05, 587.33, 0.07, 0.16, 'sine');
      playTone(ctx, now + 0.1, 880, 0.055, 0.18, 'sine');
      break;

    case 'capture':
      playWoodImpact(ctx, now, 195, 0.22, 0.1);
      playWoodImpact(ctx, now + 0.035, 360, 0.14, 0.07);
      break;

    case 'check':
      playTone(ctx, now, 440, 0.11, 0.22, 'triangle');
      playTone(ctx, now + 0.09, 659.25, 0.12, 0.28, 'triangle');
      break;

    case 'victory':
      playTone(ctx, now, 523.25, 0.09, 0.24, 'triangle');
      playTone(ctx, now + 0.1, 659.25, 0.09, 0.24, 'triangle');
      playTone(ctx, now + 0.2, 783.99, 0.11, 0.36, 'triangle');
      playTone(ctx, now + 0.32, 1046.5, 0.1, 0.45, 'sine');
      break;

    case 'illegal':
      playWoodImpact(ctx, now, 135, 0.12, 0.055);
      playWoodImpact(ctx, now + 0.065, 110, 0.1, 0.06);
      break;
  }
}
