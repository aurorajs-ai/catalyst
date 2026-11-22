import { vi } from 'vitest';
import {
  createVoiceLevelMeter,
  VOICE_LEVEL_DOT,
  VOICE_LEVEL_MAX,
  type VoiceLevelEnvironment,
} from './tools-assistant-voice-level';

const SAMPLE_RATE = 48_000;
const FFT_SIZE = 256;
const BIN_HZ = SAMPLE_RATE / FFT_SIZE;
const binOf = (hz: number): number => Math.round(hz / BIN_HZ);
const DOTS = [VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT];

function setup() {
  const spectrum = new Uint8Array(FFT_SIZE / 2);
  const analyser = {
    fftSize: 0,
    frequencyBinCount: FFT_SIZE / 2,
    smoothingTimeConstant: -1,
    getByteFrequencyData: vi.fn((target: Uint8Array) => target.set(spectrum)),
    disconnect: vi.fn(),
  };
  const mediaSource = { connect: vi.fn(), disconnect: vi.fn() };
  const context = {
    sampleRate: SAMPLE_RATE,
    createMediaStreamSource: vi.fn(() => mediaSource),
    createAnalyser: vi.fn(() => analyser),
    close: vi.fn(() => Promise.resolve()),
  };
  let pending: FrameRequestCallback | null = null;
  let nextId = 1;
  const requestFrame = vi.fn((callback: FrameRequestCallback) => {
    pending = callback;
    return nextId++;
  });
  const cancelFrame = vi.fn(() => {
    pending = null;
  });
  const environment: VoiceLevelEnvironment = {
    createAudioContext: () => context as unknown as AudioContext,
    requestFrame,
    cancelFrame,
  };
  const stream = {} as MediaStream;
  const meter = createVoiceLevelMeter(stream, environment);
  /** Runs the pending animation frame, the way the browser would. */
  const frame = (times = 1): void => {
    for (let i = 0; i < times; i++) {
      const callback = pending;
      pending = null;
      callback?.(0);
    }
  };
  const speak = (fromHz: number, toHz: number, value: number): void => {
    spectrum.fill(0);
    spectrum.fill(value, binOf(fromHz), binOf(toHz) + 1);
  };
  return {
    meter,
    context,
    analyser,
    mediaSource,
    requestFrame,
    cancelFrame,
    frame,
    speak,
    spectrum,
    stream,
  };
}

describe('createVoiceLevelMeter', () => {
  it('taps the given stream with an analyser instead of opening a new capture', () => {
    const { context, mediaSource, analyser, stream } = setup();

    expect(context.createMediaStreamSource).toHaveBeenCalledExactlyOnceWith(stream);
    expect(mediaSource.connect).toHaveBeenCalledExactlyOnceWith(analyser);
  });

  it('starts as three dots', () => {
    const { meter } = setup();

    expect(meter.levels()).toEqual(DOTS);
  });

  it('keeps three dots on silence, frame after frame', () => {
    const { meter, frame } = setup();

    frame(5);

    expect(meter.levels()).toEqual(DOTS);
  });

  it('reschedules itself every frame', () => {
    const { requestFrame, frame } = setup();
    expect(requestFrame).toHaveBeenCalledTimes(1);

    frame(2);

    expect(requestFrame).toHaveBeenCalledTimes(3);
  });

  it('grows only the band where the voice is, within [dot, max]', () => {
    const { meter, frame, speak } = setup();
    speak(1000, 3000, 255);

    frame(30);
    const [low, mid, high] = meter.levels();

    expect(low).toBe(VOICE_LEVEL_DOT);
    expect(Math.max(mid, high)).toBeGreaterThan(VOICE_LEVEL_DOT + 4);
    for (const height of meter.levels()) {
      expect(height).toBeGreaterThanOrEqual(VOICE_LEVEL_DOT);
      expect(height).toBeLessThanOrEqual(VOICE_LEVEL_MAX);
    }
  });

  it('never exceeds the maximum, even with a saturated spectrum', () => {
    const { meter, frame, spectrum } = setup();
    spectrum.fill(255);

    frame(60);

    expect(meter.levels().every((height) => height === VOICE_LEVEL_MAX)).toBe(true);
  });

  it('rises faster than it falls', () => {
    const { meter, frame, speak, spectrum } = setup();
    speak(100, 4000, 255);
    frame();
    const afterOneRisingFrame = meter.levels()[1] - VOICE_LEVEL_DOT;
    frame(30);
    const peak = meter.levels()[1];

    spectrum.fill(0);
    frame();
    const afterOneFallingFrame = peak - meter.levels()[1];

    expect(afterOneRisingFrame).toBeGreaterThan(afterOneFallingFrame);
    expect(afterOneFallingFrame).toBeGreaterThan(0);
  });

  it('returns to exact dots after the voice stops', () => {
    const { meter, frame, speak, spectrum } = setup();
    speak(100, 4000, 255);
    frame(30);
    spectrum.fill(0);

    frame(120);

    expect(meter.levels()).toEqual(DOTS);
  });

  describe('destroy', () => {
    it('cancels the pending frame, closes the context and stops updating', () => {
      const { meter, context, cancelFrame, requestFrame, frame, speak } = setup();
      frame();

      meter.destroy();
      const requestsBefore = requestFrame.mock.calls.length;
      speak(100, 4000, 255);
      frame();

      expect(cancelFrame).toHaveBeenCalledOnce();
      expect(context.close).toHaveBeenCalledOnce();
      expect(requestFrame).toHaveBeenCalledTimes(requestsBefore);
      expect(meter.levels()).toEqual(DOTS);
    });

    it('is safe to call twice', () => {
      const { meter, context } = setup();

      meter.destroy();
      meter.destroy();

      expect(context.close).toHaveBeenCalledOnce();
    });
  });
});
