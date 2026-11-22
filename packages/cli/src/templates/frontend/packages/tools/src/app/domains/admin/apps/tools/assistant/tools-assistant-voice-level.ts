import { signal, type Signal } from '@angular/core';

/** Height in px of the three columns of the level indicator: [low, mid, high] voice bands. */
export type VoiceLevels = readonly [number, number, number];

/** A 5 px column is a circle: the resting state, three dots. */
export const VOICE_LEVEL_DOT = 5;
export const VOICE_LEVEL_MAX = 16;

/** Voice range split in three bands, in Hz. */
const BANDS_HZ = [
  [85, 500],
  [500, 1500],
  [1500, 4000],
] as const;

const FFT_SIZE = 256;
/** Byte-spectrum amplitude (0-255) under which a band counts as silence, and the one that fills it. */
const NOISE_FLOOR = 40;
const FULL_SCALE = 170;
/** Share of the gap to the target covered per frame: fast to grow, slower to shrink. */
const ATTACK = 0.6;
const RELEASE = 0.15;
/** Within this distance of the target the column snaps to it, so the smoothing tail ends in exact dots. */
const SNAP_PX = 0.25;

const DOTS: VoiceLevels = [VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT];

/** Browser edges, replaceable in tests. */
export interface VoiceLevelEnvironment {
  createAudioContext(): AudioContext;
  requestFrame(callback: FrameRequestCallback): number;
  cancelFrame(handle: number): void;
}

const BROWSER_ENVIRONMENT: VoiceLevelEnvironment = {
  createAudioContext: () => new AudioContext(),
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => cancelAnimationFrame(handle),
};

export interface VoiceLevelMeter {
  /** Live column heights; three dots while silent or once destroyed. */
  readonly levels: Signal<VoiceLevels>;
  /** Stops the frame loop and closes the audio context. Idempotent. */
  destroy(): void;
}

/**
 * Measures the microphone level of the session's own stream (never a second capture) in three
 * voice bands and publishes it as column heights, one update per animation frame.
 */
export function createVoiceLevelMeter(
  stream: MediaStream,
  environment: VoiceLevelEnvironment = BROWSER_ENVIRONMENT,
): VoiceLevelMeter {
  const context = environment.createAudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  analyser.smoothingTimeConstant = 0;
  context.createMediaStreamSource(stream).connect(analyser);

  const spectrum = new Uint8Array(analyser.frequencyBinCount);
  const binHz = context.sampleRate / analyser.fftSize;
  const ranges = BANDS_HZ.map(([from, to]) => {
    const first = Math.max(1, Math.round(from / binHz));
    const last = Math.min(spectrum.length - 1, Math.max(first, Math.round(to / binHz)));
    return { first, last };
  });

  const levels = signal<VoiceLevels>(DOTS);
  let heights: number[] = [...DOTS];
  let handle: number | null = null;
  let isDestroyed = false;

  const targetHeight = (index: number): number => {
    const { first, last } = ranges[index];
    let sum = 0;
    for (let bin = first; bin <= last; bin++) sum += spectrum[bin];
    const amplitude = (sum / (last - first + 1) - NOISE_FLOOR) / FULL_SCALE;
    const normalized = Math.min(1, Math.max(0, amplitude));
    return VOICE_LEVEL_DOT + normalized * (VOICE_LEVEL_MAX - VOICE_LEVEL_DOT);
  };

  const tick = (): void => {
    analyser.getByteFrequencyData(spectrum);
    heights = heights.map((current, index) => {
      const target = targetHeight(index);
      const next = current + (target - current) * (target > current ? ATTACK : RELEASE);
      return Math.abs(next - target) < SNAP_PX ? target : next;
    });
    levels.set([heights[0], heights[1], heights[2]]);
    handle = environment.requestFrame(tick);
  };
  handle = environment.requestFrame(tick);

  return {
    levels: levels.asReadonly(),
    destroy(): void {
      if (isDestroyed) return;
      isDestroyed = true;
      if (handle !== null) environment.cancelFrame(handle);
      handle = null;
      void context.close();
      levels.set(DOTS);
    },
  };
}
