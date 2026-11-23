import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  SessionRecoveryCoordinatorService,
  TokenStore,
  type RecoveryOutcome,
} from '@aurora/modules/authentication';
import { TranslocoService } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { VOICE_LEVEL_DOT, type VoiceLevels } from './tools-assistant-voice-level';
import {
  TOOLS_ASSISTANT_VOICE_ADAPTERS,
  ToolsAssistantVoiceService,
  type ToolsAssistantVoiceMode,
  type ToolsAssistantVoiceState,
  type ToolsAssistantVoiceVadOptions,
} from './tools-assistant-voice.service';
import { ToolsAssistantService } from './tools-assistant.service';

const KEY = 'tools.assistant.Voice';
const SOCKET_URL = `${new URL(environment.api.rest).origin}/tools-assistant-voice`;

class FakeSocket {
  readonly handlers = new Map<string, (payload?: unknown) => void>();
  readonly emit = vi.fn<(event: string, payload?: unknown) => void>();
  readonly disconnect = vi.fn();
  on(event: string, handler: (payload?: unknown) => void): void {
    this.handlers.set(event, handler);
  }
  fire(event: string, payload?: unknown): void {
    const handler = this.handlers.get(event);
    if (!handler) throw new Error(`no handler registered for ${event}`);
    handler(payload);
  }
  /** Payloads of every `voice:phrase` the client sent. */
  phrases(): { audio: Uint8Array; lang: string }[] {
    return this.emit.mock.calls
      .filter(([event]) => event === 'voice:phrase')
      .map(([, payload]) => payload as { audio: Uint8Array; lang: string });
  }
  speaks(): unknown[] {
    return this.emit.mock.calls.filter(([event]) => event === 'voice:speak').map(([, p]) => p);
  }
}

class FakeSource {
  buffer: { length: number; sampleRate: number } | null = null;
  onended: (() => void) | null = null;
  readonly connect = vi.fn();
  readonly start = vi.fn();
  readonly stop = vi.fn();
}

const pcm16 = (...samples: number[]): Uint8Array => {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  samples.forEach((sample, index) => view.setInt16(index * 2, sample, true));
  return bytes;
};

const int16Of = (audio: Uint8Array): number[] => {
  const view = new DataView(audio.buffer, audio.byteOffset, audio.byteLength);
  return Array.from({ length: audio.byteLength / 2 }, (_, i) => view.getInt16(i * 2, true));
};

function setup(
  options: {
    token?: string;
    micError?: Error;
    micPending?: boolean;
    recovers?: boolean;
    /** What the coordinator answers when the refresh does not succeed; defaults to `terminate`. */
    outcome?: RecoveryOutcome;
  } = {},
) {
  const tokens = { current: options.token ?? 'jwt-1', generation: 4 };
  const recoverForOperation = vi.fn((_generation: number) => {
    if (options.recovers) tokens.current = 'jwt-2';
    const outcome: RecoveryOutcome = options.recovers ? 'retry' : (options.outcome ?? 'terminate');
    return of(outcome);
  });
  // The route guard's entry point: it never navigates, so the voice session must not use it.
  const recoverForGuard = vi.fn(() => of(true));
  const socket = new FakeSocket();
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const vad = {
    start: vi.fn(() => Promise.resolve()),
    pause: vi.fn(() => Promise.resolve()),
    destroy: vi.fn(() => Promise.resolve()),
    options: null as ToolsAssistantVoiceVadOptions | null,
  };
  const sources: FakeSource[] = [];
  const buffers: { length: number; sampleRate: number; samples: Float32Array }[] = [];
  const audioContext = {
    currentTime: 0,
    destination: {},
    createBuffer: vi.fn((_channels: number, length: number, sampleRate: number) => {
      const buffer = { length, sampleRate, samples: new Float32Array(length) };
      buffers.push(buffer);
      return { ...buffer, copyToChannel: (data: Float32Array) => buffer.samples.set(data) };
    }),
    createBufferSource: vi.fn(() => {
      const source = new FakeSource();
      sources.push(source);
      return source;
    }),
    close: vi.fn(() => Promise.resolve()),
  };
  const meter = {
    levels: signal<VoiceLevels>([VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT]),
    destroy: vi.fn(),
  };
  let resolveMic: (value: MediaStream) => void = () => undefined;
  const pendingMic = new Promise<MediaStream>((resolve) => (resolveMic = resolve));
  const adapters = {
    connect: vi.fn((_url: string, _token: string) => Promise.resolve(socket)),
    getUserMedia: vi.fn(() => {
      if (options.micPending) return pendingMic;
      return options.micError ? Promise.reject(options.micError) : Promise.resolve(stream);
    }),
    createVad: vi.fn((vadOptions: ToolsAssistantVoiceVadOptions) => {
      vad.options = vadOptions;
      return Promise.resolve(vad);
    }),
    createAudioContext: vi.fn(() => audioContext as unknown as AudioContext),
    createLevelMeter: vi.fn((_stream: MediaStream) => meter),
  };

  const messages = signal<
    { id: string; role: 'user' | 'assistant'; text: string; turnId: string | null }[]
  >([{ id: 'old', role: 'assistant', text: 'earlier', turnId: 'turn-old' }]);
  const isPending = signal(false);
  // Like the real `ask`: a question sent while another is in flight is dropped.
  const ask = vi.fn((question: string) => {
    if (isPending()) return;
    messages.update((list) => [
      ...list,
      { id: `u${list.length}`, role: 'user', text: question, turnId: null },
    ]);
    isPending.set(true);
  });
  const lang = { current: 'en' };

  TestBed.configureTestingModule({
    providers: [
      { provide: TOOLS_ASSISTANT_VOICE_ADAPTERS, useValue: adapters },
      { provide: ToolsAssistantService, useValue: { ask, isPending, messages } },
      {
        provide: TokenStore,
        useValue: {
          accessToken: () => tokens.current,
          identityGeneration: () => tokens.generation,
        },
      },
      {
        provide: SessionRecoveryCoordinatorService,
        useValue: { recoverForOperation, recoverForGuard },
      },
      { provide: TranslocoService, useValue: { getActiveLang: () => lang.current } },
    ],
  });
  const service = TestBed.inject(ToolsAssistantVoiceService);

  const settle = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
    TestBed.tick();
  };
  const expectState = (state: ToolsAssistantVoiceState) =>
    vi.waitFor(() => expect(service.state()).toBe(state));

  /** Opens a session up to the connect handshake; the mic comes only after `socket.fire('connect')`. */
  const open = (mode: ToolsAssistantVoiceMode) => service.start(mode);
  const listen = async (mode: ToolsAssistantVoiceMode) => {
    await open(mode);
    socket.fire('connect');
    await expectState('listening');
  };
  const hearPhrase = async (...samples: number[]) => {
    vad.options?.onSpeechEnd(Float32Array.from(samples));
    await settle();
  };
  const answerWith = async (turnId: string | null) => {
    if (turnId) {
      messages.update((list) => [
        ...list,
        { id: `a${list.length}`, role: 'assistant', text: 'answer', turnId },
      ]);
    }
    isPending.set(false);
    await settle();
  };
  /** Takes a hands-free session to `speaking`: phrase, transcript, answer, first audio chunk. */
  const reachSpeaking = async () => {
    await listen('hands-free');
    await hearPhrase(0.1);
    socket.fire('voice:transcript', { text: 'how do I create one?' });
    await answerWith('turn-9');
    socket.fire('voice:audio', pcm16(1, 2).buffer);
    await expectState('speaking');
  };

  return {
    service,
    socket,
    track,
    stream,
    resolveMic,
    vad,
    meter,
    sources,
    buffers,
    audioContext,
    adapters,
    recoverForOperation,
    recoverForGuard,
    tokens,
    messages,
    isPending,
    ask,
    lang,
    settle,
    expectState,
    open,
    listen,
    hearPhrase,
    answerWith,
    reachSpeaking,
  };
}

describe('ToolsAssistantVoiceService', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('opening a session', () => {
    it('connects with the access token, then asks for the mic and starts listening', async () => {
      const { service, adapters, socket, expectState } = setup({ token: 'jwt-7' });
      expect(service.state()).toBe('idle');

      await service.start('hands-free');

      expect(service.state()).toBe('connecting');
      expect(adapters.connect).toHaveBeenCalledWith(SOCKET_URL, 'jwt-7');
      expect(adapters.getUserMedia).not.toHaveBeenCalled();

      socket.fire('connect');
      await expectState('listening');
      expect(adapters.getUserMedia).toHaveBeenCalledTimes(1);
    });

    it('shows requesting-mic while the browser waits for the mic permission, then listens', async () => {
      const { service, open, socket, adapters, resolveMic, stream, expectState } = setup({
        micPending: true,
      });
      await open('hands-free');
      expect(service.state()).toBe('connecting');

      socket.fire('connect');

      await expectState('requesting-mic');
      expect(adapters.getUserMedia).toHaveBeenCalledTimes(1);
      resolveMic(stream);
      await expectState('listening');
    });

    it('Stop while the permission is pending goes idle and releases a late-granted stream', async () => {
      const { service, open, socket, resolveMic, track, stream, adapters, settle, expectState } =
        setup({ micPending: true });
      await open('hands-free');
      socket.fire('connect');
      await expectState('requesting-mic');

      service.stop();
      expect(service.state()).toBe('idle');
      resolveMic(stream);
      await settle();

      expect(service.state()).toBe('idle');
      expect(track.stop).toHaveBeenCalledTimes(1);
      expect(adapters.createVad).not.toHaveBeenCalled();
      expect(socket.disconnect).toHaveBeenCalled();
    });

    it('hands the SAME stream to the VAD', async () => {
      const { listen, adapters, vad } = setup();

      await listen('hands-free');

      const stream = await adapters.getUserMedia.mock.results[0].value;
      expect(vad.options?.stream).toBe(stream);
    });

    it('stays open with nobody speaking: silence never ends the session', async () => {
      const { service, listen, settle } = setup();
      await listen('hands-free');

      await settle();

      expect(service.state()).toBe('listening');
    });
  });

  describe('hands-free turn', () => {
    it('sends the phrase as PCM16 little-endian with the active language, then pauses the VAD', async () => {
      const { listen, hearPhrase, socket, vad, lang, service } = setup();
      lang.current = 'es';
      await listen('hands-free');

      await hearPhrase(0, 0.5, -1, 1);

      expect(socket.phrases()).toHaveLength(1);
      const [{ audio, lang: sentLang }] = socket.phrases();
      expect(audio).toBeInstanceOf(Uint8Array);
      expect(int16Of(audio)).toEqual([0, 16383, -32768, 32767]);
      expect(sentLang).toBe('es');
      expect(vad.pause).toHaveBeenCalledTimes(1);
      expect(service.state()).toBe('processing');
    });

    it('does not send speech that ends while it is processing or speaking', async () => {
      const { reachSpeaking, hearPhrase, socket, service } = setup();
      await reachSpeaking();
      expect(socket.phrases()).toHaveLength(1);

      await hearPhrase(0.2);

      expect(service.state()).toBe('speaking');
      expect(socket.phrases()).toHaveLength(1);
    });

    it('asks with the transcript, only after the transcript arrives', async () => {
      const { listen, hearPhrase, socket, ask, service } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      expect(ask).not.toHaveBeenCalled();

      socket.fire('voice:transcript', { text: '  how do I create one?  ' });

      expect(ask).toHaveBeenCalledTimes(1);
      expect(ask).toHaveBeenCalledWith('how do I create one?');
      expect(service.state()).toBe('processing');
    });

    it('asks nothing for an empty transcript and goes back to listening with the VAD resumed', async () => {
      const { listen, hearPhrase, socket, ask, vad, service, expectState } = setup();
      await listen('hands-free');
      const startsBefore = vad.start.mock.calls.length;
      await hearPhrase(0.1);

      socket.fire('voice:transcript', { text: '   ' });

      expect(ask).not.toHaveBeenCalled();
      await expectState('listening');
      expect(vad.start.mock.calls.length).toBe(startsBefore + 1);
      expect(service.errorKey()).toBeNull();
    });

    it('speaks the turn of the NEW answer, not an earlier one', async () => {
      const { listen, hearPhrase, socket, answerWith, lang } = setup();
      lang.current = 'es';
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'question' });

      await answerWith('turn-9');

      expect(socket.speaks()).toEqual([{ turnId: 'turn-9', lang: 'es' }]);
    });

    it('defers the question while an earlier ask is in flight, then speaks only its own answer', async () => {
      const { listen, hearPhrase, socket, ask, isPending, messages, answerWith, settle } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      isPending.set(true); // a typed question is still being answered
      socket.fire('voice:transcript', { text: 'spoken question' });
      await settle();
      expect(ask).not.toHaveBeenCalled();

      // The earlier ask finishes with its own answer: it must not be spoken.
      messages.update((list) => [
        ...list,
        { id: 'a-old', role: 'assistant', text: 'stale', turnId: 'turn-stale' },
      ]);
      isPending.set(false);
      await settle();
      expect(ask).toHaveBeenCalledWith('spoken question');
      expect(socket.speaks()).toEqual([]);

      await answerWith('turn-own');
      expect(socket.speaks()).toEqual([{ turnId: 'turn-own', lang: 'en' }]);
    });

    it('drops a deferred question on Stop', async () => {
      const { listen, hearPhrase, socket, ask, isPending, service, settle } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      isPending.set(true);
      socket.fire('voice:transcript', { text: 'old question' });
      service.stop();
      isPending.set(false);
      await settle();

      // A leftover deferred question would block the new session's transcript and be asked instead.
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'new question' });
      await settle();

      expect(ask).toHaveBeenCalledTimes(1);
      expect(ask).toHaveBeenCalledWith('new question');
    });

    it('does not send a phrase of 30 s or more: shows PHRASE_TOO_LONG and keeps listening', async () => {
      const { listen, socket, service, vad, settle, expectState } = setup();
      await listen('hands-free');

      vad.options?.onSpeechEnd(new Float32Array(480_000));
      await settle();

      expect(socket.phrases()).toEqual([]);
      expect(service.errorKey()).toBe(`${KEY}.Error.PHRASE_TOO_LONG`);
      await expectState('listening');
      expect(vad.pause).not.toHaveBeenCalled();
    });

    it('does not speak while the ask is still pending', async () => {
      const { listen, hearPhrase, socket, settle } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'question' });

      await settle();

      expect(socket.speaks()).toEqual([]);
    });

    it('goes back to listening when the ask ends without an answer', async () => {
      const { listen, hearPhrase, socket, answerWith, expectState, vad } = setup();
      await listen('hands-free');
      const startsBefore = vad.start.mock.calls.length;
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'question' });

      await answerWith(null);

      await expectState('listening');
      expect(socket.speaks()).toEqual([]);
      expect(vad.start.mock.calls.length).toBe(startsBefore + 1);
    });

    it('keeps the VAD paused until the playback ends, then resumes listening', async () => {
      const { reachSpeaking, socket, sources, vad, service, expectState, settle } = setup();
      await reachSpeaking();
      const startsBefore = vad.start.mock.calls.length;
      expect(sources).toHaveLength(1);

      socket.fire('voice:audio-end');
      await settle();
      expect(service.state()).toBe('speaking');
      expect(vad.start.mock.calls.length).toBe(startsBefore);

      sources[0].onended?.();
      await expectState('listening');
      expect(vad.start.mock.calls.length).toBe(startsBefore + 1);
    });

    it('waits for every queued chunk, not just the first, before listening again', async () => {
      const { reachSpeaking, socket, sources, service, expectState, settle } = setup();
      await reachSpeaking();
      socket.fire('voice:audio', pcm16(3, 4).buffer);
      socket.fire('voice:audio-end');
      expect(sources).toHaveLength(2);

      sources[0].onended?.();
      await settle();
      expect(service.state()).toBe('speaking');

      sources[1].onended?.();
      await expectState('listening');
    });

    it('plays PCM16 24 kHz, joining a sample split between two chunks', async () => {
      const { listen, hearPhrase, socket, answerWith, buffers, expectState } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });
      await answerWith('turn-9');

      const bytes = pcm16(16384, -32768);
      socket.fire('voice:audio', bytes.slice(0, 3));
      socket.fire('voice:audio', bytes.slice(3));
      await expectState('speaking');

      expect(buffers.map((b) => [b.length, b.sampleRate])).toEqual([
        [1, 24000],
        [1, 24000],
      ]);
      expect(buffers[0].samples[0]).toBeCloseTo(0.5, 3);
      expect(buffers[1].samples[0]).toBeCloseTo(-1, 3);
    });

    it('returns to listening when the server sends no audio at all', async () => {
      const { listen, hearPhrase, socket, answerWith, expectState } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });
      await answerWith('turn-9');

      socket.fire('voice:audio-end');

      await expectState('listening');
    });
  });

  describe('push-to-talk', () => {
    const frame = (...samples: number[]) => Float32Array.from(samples);

    it('sends nothing without holding, whatever the mic hears', async () => {
      const { listen, vad, socket, hearPhrase, settle } = setup();
      await listen('push-to-talk');

      vad.options?.onFrame(frame(0.1, 0.2));
      await hearPhrase(0.3);
      await settle();

      expect(socket.phrases()).toEqual([]);
    });

    it('sends exactly one phrase with the frames recorded while held', async () => {
      const { listen, vad, socket, service, settle } = setup();
      await listen('push-to-talk');
      vad.options?.onFrame(frame(0.9)); // before the press: must not be sent

      service.startRecording();
      expect(service.isRecording()).toBe(true);
      vad.options?.onFrame(frame(0, 1));
      vad.options?.onFrame(frame(-1));
      service.stopRecording();
      vad.options?.onFrame(frame(0.9)); // after the release: must not be sent
      await settle();

      expect(service.isRecording()).toBe(false);
      expect(socket.phrases()).toHaveLength(1);
      expect(int16Of(socket.phrases()[0].audio)).toEqual([0, 32767, -32768]);
      expect(service.state()).toBe('processing');
    });

    it('ends the recording at 30 s without sending: PHRASE_TOO_LONG and the exchange closes', async () => {
      const { listen, vad, socket, service, track, settle, expectState } = setup();
      await listen('push-to-talk');
      service.startRecording();

      vad.options?.onFrame(new Float32Array(479_999));
      vad.options?.onFrame(new Float32Array(1));
      await settle();
      service.stopRecording(); // the late release must change nothing

      expect(socket.phrases()).toEqual([]);
      expect(service.errorKey()).toBe(`${KEY}.Error.PHRASE_TOO_LONG`);
      await expectState('idle');
      expect(service.isRecording()).toBe(false);
      expect(track.stop).toHaveBeenCalled();
      expect(socket.disconnect).toHaveBeenCalled();
    });

    it('releases the mic and the VAD at the release, before any answer arrives', async () => {
      const { listen, vad, track, socket, service, settle } = setup();
      await listen('push-to-talk');
      service.startRecording();
      vad.options?.onFrame(frame(0.1));
      expect(track.stop).not.toHaveBeenCalled();

      service.stopRecording();
      await settle();

      expect(track.stop).toHaveBeenCalledTimes(1);
      expect(vad.destroy).toHaveBeenCalledTimes(1);
      expect(socket.disconnect).not.toHaveBeenCalled();
      expect(service.state()).toBe('processing');
    });

    it('closes the session when released without any audio', async () => {
      const { listen, socket, track, service, expectState } = setup();
      await listen('push-to-talk');

      service.startRecording();
      service.stopRecording();

      expect(socket.phrases()).toEqual([]);
      await expectState('idle');
      expect(socket.disconnect).toHaveBeenCalled();
      expect(track.stop).toHaveBeenCalled();
    });

    it('closes the session when released while still connecting', async () => {
      const { open, socket, adapters, service, settle } = setup();
      await open('push-to-talk');

      service.stopRecording();
      socket.fire('connect');
      await settle();

      expect(service.state()).toBe('idle');
      expect(socket.disconnect).toHaveBeenCalled();
      expect(adapters.getUserMedia).not.toHaveBeenCalled();
      expect(socket.phrases()).toEqual([]);
    });

    it('closes the session when released while the mic permission is pending', async () => {
      const { open, socket, service, track, resolveMic, stream, expectState } = setup({
        micPending: true,
      });
      await open('push-to-talk');
      socket.fire('connect');
      await expectState('requesting-mic');

      service.stopRecording();
      resolveMic(stream);
      await expectState('idle');

      expect(track.stop).toHaveBeenCalled();
      expect(socket.phrases()).toEqual([]);
    });

    it('closes the session when released once listening but before recording started', async () => {
      const { listen, service, socket, expectState } = setup();
      await listen('push-to-talk');

      service.stopRecording();

      await expectState('idle');
      expect(socket.disconnect).toHaveBeenCalled();
    });

    it('records at once when startRecording is called as soon as it is listening', async () => {
      const { listen, vad, service, socket } = setup();
      await listen('push-to-talk');

      service.startRecording();
      vad.options?.onFrame(frame(0.4));
      service.stopRecording();

      expect(socket.phrases()).toHaveLength(1);
    });

    it('does not record while the assistant is processing', async () => {
      const { listen, vad, socket, service, settle } = setup();
      await listen('push-to-talk');
      service.startRecording();
      vad.options?.onFrame(frame(0.1));
      service.stopRecording();
      await settle();

      service.startRecording();

      expect(service.isRecording()).toBe(false);
      expect(socket.phrases()).toHaveLength(1);
    });

    it('ignores the hold in hands-free', async () => {
      const { listen, service } = setup();
      await listen('hands-free');

      service.startRecording();

      expect(service.isRecording()).toBe(false);
    });

    const speakOnePhrase = async (ctx: ReturnType<typeof setup>) => {
      await ctx.listen('push-to-talk');
      ctx.service.startRecording();
      ctx.vad.options?.onFrame(frame(0.1));
      ctx.service.stopRecording();
      await ctx.settle();
    };

    it('closes by itself when the answer audio ends', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });
      await ctx.answerWith('turn-9');
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);
      await ctx.expectState('speaking');
      ctx.socket.fire('voice:audio-end');
      expect(ctx.service.state()).toBe('speaking');

      ctx.sources[0].onended?.();

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.socket.disconnect).toHaveBeenCalled();
    });

    it('closes by itself when the transcript is empty', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);

      ctx.socket.fire('voice:transcript', { text: '  ' });

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.socket.disconnect).toHaveBeenCalled();
    });

    it('closes by itself, keeping the error, when the server fails the turn', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);

      ctx.socket.fire('voice:error', { code: 'PHRASE_INVALID' });

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.service.errorKey()).toBe(`${KEY}.Error.PHRASE_INVALID`);
      expect(ctx.socket.disconnect).toHaveBeenCalled();
    });

    it('closes by itself when the ask ends without an answer', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });

      await ctx.answerWith(null);

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.socket.disconnect).toHaveBeenCalled();
    });

    it('a new exchange after Stop cuts the audio and opens a fresh connection', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });
      await ctx.answerWith('turn-9');
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);
      await ctx.expectState('speaking');

      ctx.service.stop();
      await ctx.service.start('push-to-talk');

      expect(ctx.sources[0].stop).toHaveBeenCalled();
      expect(ctx.adapters.connect).toHaveBeenCalledTimes(2);
      expect(ctx.service.state()).toBe('connecting');
      expect(ctx.socket.speaks()).toEqual([{ turnId: 'turn-9', lang: 'en' }]);
    });
  });

  describe('microphone level', () => {
    const DOTS = [VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT];
    const LOUD: VoiceLevels = [8, 16, 11];

    it('measures the SAME stream as the session, never a second capture', async () => {
      const { adapters, stream, listen } = setup();

      await listen('hands-free');

      expect(adapters.createLevelMeter).toHaveBeenCalledExactlyOnceWith(stream);
      expect(adapters.getUserMedia).toHaveBeenCalledOnce();
    });

    it('is three dots before the session listens', async () => {
      const { service, meter, open } = setup();
      meter.levels.set(LOUD);

      expect(service.levels()).toEqual(DOTS);
      await open('hands-free');
      expect(service.levels()).toEqual(DOTS);
    });

    it('follows the mic while listening in hands-free', async () => {
      const { service, meter, listen } = setup();
      await listen('hands-free');

      meter.levels.set(LOUD);

      expect(service.levels()).toEqual(LOUD);
    });

    it('goes back to dots while the assistant processes, whatever the mic hears', async () => {
      const { service, meter, listen, hearPhrase } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      meter.levels.set(LOUD);

      expect(service.state()).toBe('processing');
      expect(service.levels()).toEqual(DOTS);
    });

    it('in push-to-talk follows the mic only while recording', async () => {
      const { service, meter, listen } = setup();
      await listen('push-to-talk');
      meter.levels.set(LOUD);
      expect(service.levels()).toEqual(DOTS);

      service.startRecording();

      expect(service.levels()).toEqual(LOUD);
    });

    it('releases the meter on Stop', async () => {
      const { service, meter, listen } = setup();
      await listen('hands-free');

      service.stop();

      expect(meter.destroy).toHaveBeenCalledOnce();
      expect(service.levels()).toEqual(DOTS);
    });

    it('releases the meter when the push-to-talk mic is released', async () => {
      const { service, meter, listen, vad } = setup();
      await listen('push-to-talk');
      service.startRecording();
      vad.options?.onFrame(Float32Array.of(0.2));

      service.stopRecording();

      expect(meter.destroy).toHaveBeenCalledOnce();
    });

    it('releases the meter when the session closes with an error', async () => {
      const { meter, socket, listen } = setup();
      await listen('hands-free');

      socket.fire('disconnect');

      expect(meter.destroy).toHaveBeenCalledOnce();
    });

    it('does not keep a meter for a stream that arrives after Stop', async () => {
      const { service, adapters, socket, resolveMic, stream, open, settle } = setup({
        micPending: true,
      });
      await open('hands-free');
      socket.fire('connect');
      service.stop();

      resolveMic(stream);
      await settle();

      expect(adapters.createLevelMeter).not.toHaveBeenCalled();
    });
  });

  describe('stop', () => {
    const states = ['connecting', 'listening', 'processing', 'speaking'] as const;

    it.each(states)('from %s releases everything and goes idle', async (state) => {
      const ctx = setup();
      if (state === 'connecting') await ctx.open('hands-free');
      if (state === 'listening') await ctx.listen('hands-free');
      if (state === 'processing') {
        await ctx.listen('hands-free');
        await ctx.hearPhrase(0.1);
      }
      if (state === 'speaking') await ctx.reachSpeaking();
      expect(ctx.service.state()).toBe(state);

      ctx.service.stop();
      await ctx.settle();

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.socket.disconnect).toHaveBeenCalled();
      if (state !== 'connecting') {
        expect(ctx.track.stop).toHaveBeenCalled();
        expect(ctx.vad.destroy).toHaveBeenCalled();
      }
      if (state === 'speaking') {
        expect(ctx.sources[0].stop).toHaveBeenCalled();
        expect(ctx.audioContext.close).toHaveBeenCalled();
      }
    });

    it('while connecting, never asks for the mic once the handshake finishes', async () => {
      const { open, service, socket, adapters, settle } = setup();
      await open('hands-free');

      service.stop();
      socket.fire('connect');
      await settle();

      expect(adapters.getUserMedia).not.toHaveBeenCalled();
      expect(service.state()).toBe('idle');
    });

    it('while the mic is being granted, releases the stream that arrives late', async () => {
      const { open, service, socket, track, settle, vad } = setup();
      await open('hands-free');
      socket.fire('connect');

      service.stop();
      await settle();

      expect(track.stop).toHaveBeenCalled();
      expect(vad.options).toBeNull();
      expect(service.state()).toBe('idle');
    });

    it('does not speak an answer that arrives after Stop', async () => {
      const { listen, hearPhrase, socket, service, answerWith } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });

      service.stop();
      await answerWith('turn-9');

      expect(socket.speaks()).toEqual([]);
    });

    it('drops a held push-to-talk recording', async () => {
      const { listen, vad, service } = setup();
      await listen('push-to-talk');
      service.startRecording();
      vad.options?.onFrame(Float32Array.from([0.1]));

      service.stop();

      expect(service.isRecording()).toBe(false);
    });
  });

  describe('errors map to translation keys', () => {
    it.each([
      'INVALID_PAYLOAD',
      'PHRASE_INVALID',
      'PHRASE_TOO_LONG',
      'BUSY',
      'TURN_NOT_FOUND',
      'VOICE_FAILED',
    ])('voice:error %s ends the turn and keeps the session open', async (code) => {
      const { listen, hearPhrase, socket, service, expectState } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);

      socket.fire('voice:error', { code });

      expect(service.errorKey()).toBe(`${KEY}.Error.${code}`);
      await expectState('listening');
    });

    it('treats an unknown code as VOICE_FAILED, never as a key built from server text', async () => {
      const { listen, socket, service } = setup();
      await listen('hands-free');

      socket.fire('voice:error', { code: 'SECRET_PROVIDER_TEXT' });

      expect(service.errorKey()).toBe(`${KEY}.Error.VOICE_FAILED`);
    });

    it('voice:session-ended closes the session and releases the mic', async () => {
      const { listen, socket, service, track, expectState } = setup();
      await listen('hands-free');

      socket.fire('voice:session-ended', { reason: 'unauthorized' });

      await expectState('idle');
      expect(service.errorKey()).toBe(`${KEY}.SessionEnded.unauthorized`);
      expect(track.stop).toHaveBeenCalled();
    });

    it.each([
      ['unavailable', `${KEY}.SessionEnded.unavailable`],
      ['something-else', `${KEY}.SessionEnded.disconnected`],
    ])('voice:session-ended with reason %s shows %s', async (reason, key) => {
      const { listen, socket, service, expectState } = setup();
      await listen('hands-free');

      socket.fire('voice:session-ended', { reason });

      await expectState('idle');
      expect(service.errorKey()).toBe(key);
    });

    it('an unauthorized handshake refreshes the session and retries ONCE with the new token', async () => {
      const { open, socket, service, adapters, recoverForOperation, recoverForGuard, expectState } =
        setup({ recovers: true });
      await open('hands-free');

      socket.fire('connect_error', new Error('unauthorized'));

      await vi.waitFor(() => expect(adapters.connect).toHaveBeenCalledTimes(2));
      expect(adapters.connect).toHaveBeenLastCalledWith(SOCKET_URL, 'jwt-2');
      expect(recoverForOperation).toHaveBeenCalledTimes(1);
      expect(recoverForGuard).not.toHaveBeenCalled();
      expect(service.errorKey()).toBeNull();
      socket.fire('connect');
      await expectState('listening');
    });

    it('recovers under the identity generation the refused handshake was sent with', async () => {
      const { open, socket, tokens, recoverForOperation, settle } = setup({ recovers: true });
      await open('hands-free');
      tokens.generation = 9; // the identity changed while the handshake was in flight

      socket.fire('connect_error', new Error('unauthorized'));
      await settle();

      expect(recoverForOperation).toHaveBeenCalledWith(4);
    });

    it('an unauthorized handshake refused again after the refresh keeps the unauthorized message', async () => {
      const { open, socket, service, adapters, recoverForOperation, expectState } = setup({
        recovers: true,
      });
      await open('hands-free');
      socket.fire('connect_error', new Error('unauthorized'));
      await vi.waitFor(() => expect(adapters.connect).toHaveBeenCalledTimes(2));

      socket.fire('connect_error', new Error('unauthorized'));

      await expectState('idle');
      expect(service.errorKey()).toBe(`${KEY}.Refused.unauthorized`);
      expect(adapters.connect).toHaveBeenCalledTimes(2);
      expect(recoverForOperation).toHaveBeenCalledTimes(1);
    });

    it('an unauthorized handshake whose refresh ends in terminate keeps the unauthorized message and never reconnects', async () => {
      const { open, socket, service, adapters, recoverForOperation, expectState } = setup({
        recovers: false,
      });
      await open('hands-free');

      socket.fire('connect_error', new Error('unauthorized'));

      await expectState('idle');
      expect(service.errorKey()).toBe(`${KEY}.Refused.unauthorized`);
      expect(recoverForOperation).toHaveBeenCalledTimes(1);
      expect(adapters.connect).toHaveBeenCalledTimes(1);
    });

    it('Stop while the session refresh is in flight never reconnects', async () => {
      const { open, socket, service, adapters, settle } = setup({ recovers: true });
      await open('hands-free');

      socket.fire('connect_error', new Error('unauthorized'));
      service.stop();
      await settle();

      expect(adapters.connect).toHaveBeenCalledTimes(1);
      expect(service.state()).toBe('idle');
    });

    it.each(['forbidden', 'unavailable'])(
      'a handshake refused as %s is not retried',
      async (reason) => {
        const { open, socket, recoverForOperation, expectState } = setup({ recovers: true });
        await open('hands-free');

        socket.fire('connect_error', new Error(reason));

        await expectState('idle');
        expect(recoverForOperation).not.toHaveBeenCalled();
      },
    );

    it.each(['unauthorized', 'forbidden', 'unavailable'])(
      'a handshake refused as %s never asks for the mic',
      async (reason) => {
        const { open, socket, service, adapters, expectState } = setup();
        await open('hands-free');

        socket.fire('connect_error', new Error(reason));

        await expectState('idle');
        expect(service.errorKey()).toBe(`${KEY}.Refused.${reason}`);
        expect(adapters.getUserMedia).not.toHaveBeenCalled();
        expect(socket.disconnect).toHaveBeenCalled();
      },
    );

    it('a connection failure that is not a refusal maps to CONNECTION_FAILED', async () => {
      const { open, socket, service, expectState } = setup();
      await open('hands-free');

      socket.fire('connect_error', new Error('xhr poll error'));

      await expectState('idle');
      expect(service.errorKey()).toBe(`${KEY}.Error.CONNECTION_FAILED`);
    });

    it('a denied mic maps to MIC_DENIED and closes the connection', async () => {
      const { open, socket, service, expectState } = setup({ micError: new Error('denied') });
      await open('hands-free');

      socket.fire('connect');

      await expectState('idle');
      expect(service.errorKey()).toBe(`${KEY}.Error.MIC_DENIED`);
      expect(socket.disconnect).toHaveBeenCalled();
    });

    it('a connection that drops while open maps to a session-ended key', async () => {
      const { listen, socket, service, expectState } = setup();
      await listen('hands-free');

      socket.fire('disconnect');

      await expectState('idle');
      expect(service.errorKey()).toBe(`${KEY}.SessionEnded.disconnected`);
    });

    it('does not report our own disconnect as an error', async () => {
      const { listen, socket, service, settle } = setup();
      await listen('hands-free');

      service.stop();
      socket.fire('disconnect');
      await settle();

      expect(service.errorKey()).toBeNull();
    });

    it('a new session clears the previous error', async () => {
      const { listen, socket, service, open } = setup();
      await listen('hands-free');
      socket.fire('voice:error', { code: 'BUSY' });
      service.stop();
      expect(service.errorKey()).not.toBeNull();

      await open('hands-free');

      expect(service.errorKey()).toBeNull();
    });
  });
});
