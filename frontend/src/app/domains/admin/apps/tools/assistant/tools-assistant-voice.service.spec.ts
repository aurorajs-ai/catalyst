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

// The default adapter loads the VAD on demand; only the options it hands over are observed here.
vi.mock('@ricky0123/vad-web', () => ({
  MicVAD: { new: vi.fn((options: unknown) => Promise.resolve({ options })) },
}));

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
  phrases(): {
    audio: Uint8Array;
    lang: string;
    conversationId: string;
    route: string;
    form?: unknown;
    screen?: unknown;
  }[] {
    return this.emit.mock.calls
      .filter(([event]) => event === 'voice:phrase')
      .map(([, payload]) => payload as ReturnType<FakeSocket['phrases']>[number]);
  }
  /** How many `voice:cancel-speech` the client sent. */
  cancels(): number {
    return this.emit.mock.calls.filter(([event]) => event === 'voice:cancel-speech').length;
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

/** The stored turn the server emits as `voice:turn`. */
const TURN = {
  question: 'how do I create one?',
  turnId: 'turn-9',
  answer: 'Press New.',
  coverage: 'ANSWERED',
  citations: [{ sectionId: 'tools.job.intro', chapterId: 'tools.job', title: 'Jobs' }],
  actions: [
    {
      actionId: 'tools.job.create',
      label: 'Create a job',
      route: '/tools/job',
      kind: 'create',
      tourId: null,
      detailMode: 'dialog',
      prefill: [{ field: 'priority', value: 'EXPRESS' }],
    },
  ],
  formWrites: [{ field: 'priority', value: 'EXPRESS' }],
  focusField: 'priority',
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
  // One socket per connection, like the real adapter: the first is `socket`.
  const sockets: FakeSocket[] = [new FakeSocket()];
  const socket = sockets[0];
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const vad = {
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
    connect: vi.fn((_url: string, _token: string) => {
      const next = adapters.connect.mock.calls.length - 1;
      sockets[next] ??= new FakeSocket();
      return Promise.resolve(sockets[next]);
    }),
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

  // The slice of the chat the voice session talks to. Like the real one, a voice question marks
  // the chat pending until its turn is applied or failed.
  const lang = { current: 'en' };
  const isPending = signal(false);
  const form = { current: null as unknown };
  const screen = { current: null as unknown };
  const registration = { current: { formId: 'tools.job' } as unknown };
  const captures = { count: 0 };
  const assistant = {
    isPending,
    captureAskContext: vi.fn(() => ({
      lang: lang.current,
      conversationId: 'conversation-1',
      route: `/tools/job#${++captures.count}`,
      form: form.current,
      screen: screen.current,
      sentFrom: registration.current,
    })),
    openVoiceQuestion: vi.fn((_question: string) => isPending.set(true)),
    applyVoiceTurn: vi.fn((_turn: unknown, _sentFrom: unknown) => isPending.set(false)),
    failVoiceTurn: vi.fn(() => isPending.set(false)),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: TOOLS_ASSISTANT_VOICE_ADAPTERS, useValue: adapters },
      { provide: ToolsAssistantService, useValue: assistant },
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
  /** The VAD confirms speech and the phrase ends, as one spoken phrase does. */
  const hearPhrase = async (...samples: number[]) => {
    vad.options?.onSpeechRealStart();
    vad.options?.onSpeechEnd(Float32Array.from(samples));
    await settle();
  };
  /** Takes a hands-free session to `speaking`: phrase, transcript, first audio chunk. */
  const reachSpeaking = async () => {
    await listen('hands-free');
    await hearPhrase(0.1);
    socket.fire('voice:transcript', { text: TURN.question });
    socket.fire('voice:audio', pcm16(1, 2).buffer);
    await expectState('speaking');
  };

  return {
    service,
    socket,
    sockets,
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
    assistant,
    isPending,
    form,
    screen,
    registration,
    lang,
    settle,
    expectState,
    open,
    listen,
    hearPhrase,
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

  describe('the vad adapter', () => {
    it('hands the service a hook for confirmed speech, not for the first sound', async () => {
      const { listen, vad } = setup();

      await listen('hands-free');

      expect(vad.options?.onSpeechRealStart).toBeTypeOf('function');
      expect(vad.options).not.toHaveProperty('onSpeechStart');
    });
  });

  describe('hands-free turn', () => {
    it('sends the phrase as PCM16 little-endian with the language and the ask context', async () => {
      const { listen, hearPhrase, socket, lang, service, form, screen } = setup();
      lang.current = 'es';
      form.current = { formId: 'tools.job', mode: 'new', fields: [] };
      screen.current = { screenId: 'tools.job' };
      await listen('hands-free');

      await hearPhrase(0, 0.5, -1, 1);

      expect(socket.phrases()).toHaveLength(1);
      const [phrase] = socket.phrases();
      expect(phrase.audio).toBeInstanceOf(Uint8Array);
      expect(int16Of(phrase.audio)).toEqual([0, 16383, -32768, 32767]);
      expect(phrase).toMatchObject({
        lang: 'es',
        conversationId: 'conversation-1',
        route: '/tools/job#1',
        form: { formId: 'tools.job', mode: 'new', fields: [] },
        screen: { screenId: 'tools.job' },
      });
      expect(service.state()).toBe('processing');
    });

    it('omits the form and the screen from the phrase when there are none', async () => {
      const { listen, hearPhrase, socket } = setup();
      await listen('hands-free');

      await hearPhrase(0.1);

      expect(socket.phrases()[0]).not.toHaveProperty('form');
      expect(socket.phrases()[0]).not.toHaveProperty('screen');
    });

    it('takes the ask context when the phrase is sent, not before', async () => {
      const { listen, assistant, hearPhrase } = setup();
      await listen('hands-free');
      expect(assistant.captureAskContext).not.toHaveBeenCalled();

      await hearPhrase(0.1);

      expect(assistant.captureAskContext).toHaveBeenCalledOnce();
    });

    it('never pauses or destroys the vad across a turn: it keeps listening', async () => {
      const { reachSpeaking, adapters, vad, socket, sources } = setup();
      await reachSpeaking();
      socket.fire('voice:audio-end');
      sources[0].onended?.();

      expect(adapters.createVad).toHaveBeenCalledOnce();
      expect(vad.destroy).not.toHaveBeenCalled();
    });

    it('shows the transcript as the user message, trimmed, only after it arrives', async () => {
      const { listen, hearPhrase, socket, assistant, service } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      expect(assistant.openVoiceQuestion).not.toHaveBeenCalled();

      socket.fire('voice:transcript', { text: '  how do I create one?  ' });

      expect(assistant.openVoiceQuestion).toHaveBeenCalledExactlyOnceWith('how do I create one?');
      expect(service.state()).toBe('processing');
    });

    it('asks nothing over GraphQL and never sends voice:speak: the server asks over the socket', async () => {
      const { reachSpeaking, socket } = setup();
      await reachSpeaking();
      socket.fire('voice:audio-end');
      socket.fire('voice:turn', TURN);

      expect(socket.emit.mock.calls.map(([event]) => event)).toEqual(['voice:phrase']);
    });

    it('ignores an empty transcript, goes back to listening and frees the next phrase', async () => {
      const { listen, hearPhrase, socket, assistant, service, expectState, settle } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);

      socket.fire('voice:transcript', { text: '   ' });

      expect(assistant.openVoiceQuestion).not.toHaveBeenCalled();
      await expectState('listening');
      expect(service.errorKey()).toBeNull();
      await hearPhrase(0.2);
      await settle();
      expect(socket.phrases()).toHaveLength(2);
    });

    it('renders the stored turn with the form the phrase was sent from', async () => {
      const { reachSpeaking, socket, assistant, registration } = setup();
      await reachSpeaking();
      const sentFrom = registration.current;
      registration.current = { formId: 'tools.other' }; // the form changes while the turn runs

      socket.fire('voice:turn', TURN);

      expect(assistant.applyVoiceTurn).toHaveBeenCalledExactlyOnceWith(
        {
          turnId: 'turn-9',
          answer: 'Press New.',
          coverage: 'ANSWERED',
          citations: TURN.citations,
          actions: TURN.actions,
          formWrites: TURN.formWrites,
          focusField: 'priority',
        },
        sentFrom,
      );
    });

    it.each([
      ['no payload', undefined],
      ['no answer', { ...TURN, answer: undefined }],
      ['no turn id', { ...TURN, turnId: undefined }],
      ['citations that are not a list', { ...TURN, citations: 'x' }],
      ['an action without an id', { ...TURN, actions: [{ label: 'x' }] }],
      ['a form write without a value', { ...TURN, formWrites: [{ field: 'priority' }] }],
    ])(
      'does not render a turn with %s: the question is released with an error',
      async (_label, payload) => {
        const { reachSpeaking, socket, assistant, service } = setup();
        await reachSpeaking();

        socket.fire('voice:turn', payload);

        expect(assistant.applyVoiceTurn).not.toHaveBeenCalled();
        expect(assistant.failVoiceTurn).toHaveBeenCalledOnce();
        expect(service.errorKey()).toBe(`${KEY}.Error.VOICE_FAILED`);
      },
    );

    it('does not send a phrase of 30 s or more: shows PHRASE_TOO_LONG and keeps listening', async () => {
      const { listen, socket, service, vad, settle, expectState } = setup();
      await listen('hands-free');

      vad.options?.onSpeechRealStart();
      vad.options?.onSpeechEnd(new Float32Array(480_000));
      await settle();

      expect(socket.phrases()).toEqual([]);
      expect(service.errorKey()).toBe(`${KEY}.Error.PHRASE_TOO_LONG`);
      await expectState('listening');
    });

    it('listens again when the audio ends, even before the turn is stored, and still renders it', async () => {
      const { reachSpeaking, socket, sources, service, assistant, expectState } = setup();
      await reachSpeaking();

      socket.fire('voice:audio-end');
      sources[0].onended?.();
      await expectState('listening');
      expect(assistant.applyVoiceTurn).not.toHaveBeenCalled();

      socket.fire('voice:turn', TURN);

      expect(assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(service.state()).toBe('listening');
    });

    it('keeps speaking when the turn arrives before the playback ends', async () => {
      const { reachSpeaking, socket, sources, service, assistant, expectState } = setup();
      await reachSpeaking();
      socket.fire('voice:audio-end');

      socket.fire('voice:turn', TURN);

      expect(assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(service.state()).toBe('speaking');
      sources[0].onended?.();
      await expectState('listening');
    });

    it('finishes the turn once: a second audio end changes nothing', async () => {
      const { reachSpeaking, socket, sources, service, audioContext, expectState } = setup();
      await reachSpeaking();
      socket.fire('voice:audio-end');
      sources[0].onended?.();
      await expectState('listening');

      socket.fire('voice:audio-end');

      expect(service.state()).toBe('listening');
      expect(audioContext.close).toHaveBeenCalledOnce();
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
      const { listen, hearPhrase, socket, buffers, expectState } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });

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

    it('returns to listening when the turn ends without any audio', async () => {
      const { listen, hearPhrase, socket, expectState } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });

      socket.fire('voice:turn', TURN);

      await expectState('listening');
    });
  });

  describe('gapless playback', () => {
    /** 0.1 s of audio at 24 kHz. */
    const tenth = () => pcm16(...new Array<number>(2400).fill(100)).buffer;

    it('schedules each chunk at the end of the previous one, across sentences', async () => {
      const { reachSpeaking, socket, sources } = setup();
      await reachSpeaking(); // a tiny first chunk of 2 samples
      socket.fire('voice:audio', tenth()); // first sentence
      socket.fire('voice:audio', tenth()); // second sentence, no reset in between

      const starts = sources.map((source) => source.start.mock.calls[0][0] as number);
      expect(starts[0]).toBe(0);
      expect(starts[1]).toBeCloseTo(2 / 24_000, 6);
      expect(starts[2]).toBeCloseTo(2 / 24_000 + 0.1, 6);
    });

    it('starts at the clock when the queue ran dry, never in the past', async () => {
      const { reachSpeaking, socket, sources, audioContext } = setup();
      await reachSpeaking();
      audioContext.currentTime = 5;

      socket.fire('voice:audio', tenth());

      expect(sources[1].start.mock.calls[0][0]).toBe(5);
    });

    it('does not reset the timeline between chunks of one turn', async () => {
      const { reachSpeaking, socket, audioContext } = setup();
      await reachSpeaking();

      socket.fire('voice:audio', tenth());
      socket.fire('voice:audio', tenth());

      expect(audioContext.close).not.toHaveBeenCalled();
    });
  });

  describe('barge-in', () => {
    it('cuts the playback and tells the server when confirmed speech starts over the answer', async () => {
      const { reachSpeaking, vad, sources, audioContext, socket, service, track } = setup();
      await reachSpeaking();

      vad.options?.onSpeechRealStart();

      expect(sources[0].stop).toHaveBeenCalled();
      expect(audioContext.close).toHaveBeenCalled();
      expect(socket.cancels()).toBe(1);
      expect(service.state()).toBe('listening');
      expect(socket.disconnect).not.toHaveBeenCalled();
      expect(track.stop).not.toHaveBeenCalled();
    });

    it('also cuts while the answer is still being prepared, so no audio of that turn plays', async () => {
      const { listen, hearPhrase, vad, socket, service, buffers } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });
      expect(service.state()).toBe('processing');

      vad.options?.onSpeechRealStart();
      socket.fire('voice:audio', pcm16(1, 2).buffer); // already on the wire

      expect(socket.cancels()).toBe(1);
      expect(service.state()).toBe('listening');
      expect(buffers).toEqual([]);
    });

    it('ignores the audio of the cut turn that is still arriving', async () => {
      const { reachSpeaking, vad, socket, buffers } = setup();
      await reachSpeaking();
      vad.options?.onSpeechRealStart();
      const before = buffers.length;

      socket.fire('voice:audio', pcm16(3, 4).buffer);
      socket.fire('voice:audio-end');

      expect(buffers).toHaveLength(before);
    });

    it('does nothing for confirmed speech while listening with no turn in flight', async () => {
      const { listen, vad, socket, service } = setup();
      await listen('hands-free');

      vad.options?.onSpeechRealStart();

      expect(socket.cancels()).toBe(0);
      expect(service.state()).toBe('listening');
    });

    it('does nothing in push-to-talk: the hold is the only gesture', async () => {
      const ctx = setup();
      await ctx.listen('push-to-talk');
      ctx.service.startRecording();
      ctx.vad.options?.onFrame(Float32Array.of(0.1));
      ctx.service.stopRecording();
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);

      ctx.vad.options?.onSpeechRealStart();

      expect(ctx.socket.cancels()).toBe(0);
    });
  });

  describe('a phrase that ends while a turn is running', () => {
    it('is held and sent only when the previous turn is stored, with the context of that moment', async () => {
      const { reachSpeaking, vad, socket, assistant, service, settle } = setup();
      await reachSpeaking();
      vad.options?.onSpeechRealStart();

      vad.options?.onSpeechEnd(Float32Array.of(0.3));
      await settle();
      expect(socket.phrases()).toHaveLength(1);
      expect(service.state()).toBe('processing');

      socket.fire('voice:turn', TURN);
      await settle();

      expect(assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(socket.phrases()).toHaveLength(2);
      expect(int16Of(socket.phrases()[1].audio)).toEqual([9830]);
      expect(socket.phrases()[1].route).toBe('/tools/job#2');
    });

    it('is sent too when the previous turn ends with an error', async () => {
      const { reachSpeaking, vad, socket, settle } = setup();
      await reachSpeaking();
      vad.options?.onSpeechRealStart();
      vad.options?.onSpeechEnd(Float32Array.of(0.3));

      socket.fire('voice:error', { code: 'ACCOUNT_LIMIT' });
      await settle();

      expect(socket.phrases()).toHaveLength(2);
    });

    it('is held while a typed question of the chat is pending, and sent when it settles', async () => {
      const { listen, isPending, hearPhrase, socket, service, settle } = setup();
      await listen('hands-free');
      isPending.set(true);

      await hearPhrase(0.2);
      expect(socket.phrases()).toEqual([]);
      expect(service.state()).toBe('processing');

      isPending.set(false);
      await settle();

      expect(socket.phrases()).toHaveLength(1);
    });

    it('sends several held phrases in order, one per settled turn', async () => {
      const { reachSpeaking, vad, socket, settle } = setup();
      await reachSpeaking();
      vad.options?.onSpeechRealStart();
      vad.options?.onSpeechEnd(Float32Array.of(0.1));
      vad.options?.onSpeechRealStart();
      vad.options?.onSpeechEnd(Float32Array.of(0.2));
      await settle();

      socket.fire('voice:turn', TURN);
      await settle();
      expect(socket.phrases()).toHaveLength(2);
      expect(int16Of(socket.phrases()[1].audio)).toEqual([3276]);

      socket.fire('voice:turn', { ...TURN, turnId: 'turn-10' });
      await settle();
      expect(socket.phrases()).toHaveLength(3);
      expect(int16Of(socket.phrases()[2].audio)).toEqual([6553]);
    });

    it('is dropped on Stop', async () => {
      const { reachSpeaking, vad, socket, service, settle } = setup();
      await reachSpeaking();
      vad.options?.onSpeechRealStart();
      vad.options?.onSpeechEnd(Float32Array.of(0.3));

      service.stop();
      socket.fire('voice:turn', TURN);
      await settle();

      expect(socket.phrases()).toHaveLength(1);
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

    it('sends the phrase with the ask context', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);

      expect(ctx.socket.phrases()[0]).toMatchObject({
        conversationId: 'conversation-1',
        route: '/tools/job#1',
        lang: 'en',
      });
    });

    it('holds the phrase while a typed question is pending, then sends it exactly once', async () => {
      const ctx = setup();
      await ctx.listen('push-to-talk');
      ctx.isPending.set(true);
      ctx.service.startRecording();
      ctx.vad.options?.onFrame(frame(0.1));

      ctx.service.stopRecording();
      await ctx.settle();

      expect(ctx.socket.phrases()).toEqual([]);
      expect(ctx.service.state()).toBe('processing');
      expect(ctx.socket.disconnect).not.toHaveBeenCalled();

      ctx.isPending.set(false);
      await ctx.settle();

      expect(ctx.socket.phrases()).toHaveLength(1);
      expect(int16Of(ctx.socket.phrases()[0].audio)).toEqual([3276]);
      await ctx.settle();
      expect(ctx.socket.phrases()).toHaveLength(1);
    });

    it('does not close the session before the held phrase is answered', async () => {
      const ctx = setup();
      await ctx.listen('push-to-talk');
      ctx.isPending.set(true);
      ctx.service.startRecording();
      ctx.vad.options?.onFrame(frame(0.1));
      ctx.service.stopRecording();
      ctx.isPending.set(false);
      await ctx.settle();
      expect(ctx.socket.phrases()).toHaveLength(1);

      ctx.socket.fire('voice:transcript', { text: 'how?' });
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);
      ctx.socket.fire('voice:audio-end');
      ctx.socket.fire('voice:turn', TURN);
      expect(ctx.service.state()).toBe('speaking');
      ctx.sources[0].onended?.();

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
    });

    it('a new hold after Stop waits for the earlier voice turn, which is still running', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'earlier question' });
      ctx.service.stop(); // the earlier turn lingers on its own socket
      await ctx.service.start('push-to-talk');
      ctx.sockets[1].fire('connect');
      await ctx.expectState('listening');
      ctx.service.startRecording();
      ctx.vad.options?.onFrame(frame(0.2));

      ctx.service.stopRecording();
      await ctx.settle();
      expect(ctx.sockets[1].phrases()).toEqual([]);

      ctx.socket.fire('voice:turn', TURN); // the earlier turn is stored
      await ctx.settle();

      expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(ctx.sockets[1].phrases()).toHaveLength(1);
      expect(ctx.sockets[1].disconnect).not.toHaveBeenCalled();
    });

    it('drops a held phrase on Stop', async () => {
      const ctx = setup();
      await ctx.listen('push-to-talk');
      ctx.isPending.set(true);
      ctx.service.startRecording();
      ctx.vad.options?.onFrame(frame(0.1));
      ctx.service.stopRecording();

      ctx.service.stop();
      ctx.isPending.set(false);
      await ctx.settle();

      expect(ctx.socket.phrases()).toEqual([]);
    });

    it('closes by itself when the audio has ended and the turn is stored, audio last', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);
      await ctx.expectState('speaking');
      ctx.socket.fire('voice:audio-end');
      ctx.socket.fire('voice:turn', TURN);
      expect(ctx.service.state()).toBe('speaking');

      ctx.sources[0].onended?.();

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.socket.disconnect).toHaveBeenCalled();
      expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
    });

    it('closes by itself when the audio has ended and the turn is stored, turn last', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);
      await ctx.expectState('speaking');
      ctx.socket.fire('voice:audio-end');
      ctx.sources[0].onended?.();
      expect(ctx.service.state()).not.toBe('idle');

      ctx.socket.fire('voice:turn', TURN);

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.socket.disconnect).toHaveBeenCalled();
      expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
    });

    it('keeps VOICE_FAILED when the voice failed before any audio: the turn carries the failure and closes the session', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });
      ctx.socket.fire('voice:audio-end');

      ctx.socket.fire('voice:turn', { ...TURN, isSpeechFailed: true });

      expect(ctx.sources).toHaveLength(0);
      expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(ctx.service.errorKey()).toBe(`${KEY}.Error.VOICE_FAILED`);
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

    it('closes by itself, keeping the error and releasing the question, when the server fails the turn', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });

      ctx.socket.fire('voice:error', { code: 'ACCOUNT_LIMIT' });

      expect(ctx.service.state()).toBe('idle');
      expect(ctx.service.errorKey()).toBe(`${KEY}.Error.ACCOUNT_LIMIT`);
      expect(ctx.assistant.failVoiceTurn).toHaveBeenCalledOnce();
      expect(ctx.socket.disconnect).toHaveBeenCalled();
    });

    it('a new exchange after Stop cuts the audio and opens a fresh connection, the old turn still rendering', async () => {
      const ctx = setup();
      await speakOnePhrase(ctx);
      ctx.socket.fire('voice:transcript', { text: 'how?' });
      ctx.socket.fire('voice:audio', pcm16(1, 2).buffer);
      await ctx.expectState('speaking');

      ctx.service.stop();
      await ctx.service.start('push-to-talk');

      expect(ctx.sources[0].stop).toHaveBeenCalled();
      expect(ctx.adapters.connect).toHaveBeenCalledTimes(2);
      expect(ctx.service.state()).toBe('connecting');
      // The earlier turn is still running on its own socket: its answer still reaches the chat.
      expect(ctx.socket.disconnect).not.toHaveBeenCalled();
      ctx.socket.fire('voice:turn', TURN);
      expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(ctx.socket.disconnect).toHaveBeenCalledOnce();
      expect(ctx.service.state()).toBe('connecting');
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
      // A turn in flight keeps its socket open until it is stored; any other session closes at once.
      const isTurnRunning = state === 'processing' || state === 'speaking';
      expect(ctx.socket.disconnect).toHaveBeenCalledTimes(isTurnRunning ? 0 : 1);
      expect(ctx.socket.cancels()).toBe(isTurnRunning ? 1 : 0);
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

    it('drops a held push-to-talk recording', async () => {
      const { listen, vad, service } = setup();
      await listen('push-to-talk');
      service.startRecording();
      vad.options?.onFrame(Float32Array.from([0.1]));

      service.stop();

      expect(service.isRecording()).toBe(false);
    });

    describe('during a turn', () => {
      const midTurn = async () => {
        const ctx = setup();
        await ctx.reachSpeaking();
        ctx.service.stop();
        return ctx;
      };

      it('still renders the answer when its turn is stored, then disconnects', async () => {
        const ctx = await midTurn();
        const sentFrom = ctx.registration.current;
        expect(ctx.socket.disconnect).not.toHaveBeenCalled();

        ctx.socket.fire('voice:turn', TURN);

        expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ turnId: 'turn-9' }),
          sentFrom,
        );
        expect(ctx.socket.disconnect).toHaveBeenCalledOnce();
        expect(ctx.service.state()).toBe('idle');
      });

      it('tells the server once to cut the speech of the kept socket, and still renders its turn', async () => {
        const ctx = await midTurn();

        expect(ctx.socket.cancels()).toBe(1);

        ctx.socket.fire('voice:turn', TURN);

        expect(ctx.socket.cancels()).toBe(1);
        expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      });

      it('releases the question and disconnects when the turn fails', async () => {
        const ctx = await midTurn();

        ctx.socket.fire('voice:error', { code: 'PROVIDER_FAILED' });

        expect(ctx.assistant.failVoiceTurn).toHaveBeenCalledOnce();
        expect(ctx.socket.disconnect).toHaveBeenCalledOnce();
      });

      it('releases the question when the connection drops before the turn arrives', async () => {
        const ctx = await midTurn();

        ctx.socket.fire('disconnect');

        expect(ctx.assistant.failVoiceTurn).toHaveBeenCalledOnce();
        expect(ctx.assistant.applyVoiceTurn).not.toHaveBeenCalled();
      });

      it('plays nothing more and sends nothing more, whatever the server still sends', async () => {
        const ctx = await midTurn();
        const before = ctx.buffers.length;

        ctx.socket.fire('voice:audio', pcm16(3, 4).buffer);
        ctx.socket.fire('voice:audio-end');

        expect(ctx.buffers).toHaveLength(before);
        expect(ctx.socket.emit.mock.calls.map(([event]) => event)).toEqual([
          'voice:phrase',
          'voice:cancel-speech',
        ]);
      });

      it('shows the transcript of a phrase stopped before it was transcribed, and then its answer', async () => {
        const ctx = setup();
        await ctx.listen('hands-free');
        await ctx.hearPhrase(0.1);
        ctx.service.stop();

        ctx.socket.fire('voice:transcript', { text: 'how?' });
        ctx.socket.fire('voice:turn', TURN);

        expect(ctx.assistant.openVoiceQuestion).toHaveBeenCalledExactlyOnceWith('how?');
        expect(ctx.assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      });

      it('has nothing to wait for when the stopped phrase turns out to be empty', async () => {
        const ctx = setup();
        await ctx.listen('hands-free');
        await ctx.hearPhrase(0.1);
        ctx.service.stop();

        ctx.socket.fire('voice:transcript', { text: ' ' });

        expect(ctx.socket.disconnect).toHaveBeenCalledOnce();
        expect(ctx.assistant.openVoiceQuestion).not.toHaveBeenCalled();
      });

      it('destroy disconnects it at once and releases the question', async () => {
        const ctx = await midTurn();

        ctx.service.destroy();

        expect(ctx.socket.disconnect).toHaveBeenCalledOnce();
        expect(ctx.assistant.failVoiceTurn).toHaveBeenCalledOnce();
      });
    });

    it('destroy also closes an open session', async () => {
      const { listen, service, socket, track } = setup();
      await listen('hands-free');

      service.destroy();

      expect(service.state()).toBe('idle');
      expect(socket.disconnect).toHaveBeenCalledOnce();
      expect(track.stop).toHaveBeenCalled();
    });
  });

  describe('errors map to translation keys', () => {
    it.each([
      'INVALID_PAYLOAD',
      'PHRASE_INVALID',
      'PHRASE_TOO_LONG',
      'BUSY',
      'VOICE_FAILED',
      'ASSISTANT_DISABLED',
      'GLOBAL_CAP',
      'ACCOUNT_LIMIT',
      'AGENT_LIMIT',
      'QUESTION_TOO_LONG',
      'INVALID_INPUT',
      'INVALID_SCREEN',
      'PROVIDER_FAILED',
      'TURN_NOT_STORED',
    ])('voice:error %s ends the turn and keeps the session open', async (code) => {
      const { listen, hearPhrase, socket, service, assistant, expectState } = setup();
      await listen('hands-free');
      await hearPhrase(0.1);
      socket.fire('voice:transcript', { text: 'q' });

      socket.fire('voice:error', { code });

      expect(service.errorKey()).toBe(`${KEY}.Error.${code}`);
      expect(assistant.failVoiceTurn).toHaveBeenCalledOnce();
      await expectState('listening');
    });

    it('TURN_NOT_FOUND is gone: it is not a known code any more', async () => {
      const { listen, socket, service } = setup();
      await listen('hands-free');

      socket.fire('voice:error', { code: 'TURN_NOT_FOUND' });

      expect(service.errorKey()).toBe(`${KEY}.Error.VOICE_FAILED`);
    });

    it('a turn flagged with a speech failure renders the answer and shows VOICE_FAILED (hands-free)', async () => {
      const { reachSpeaking, socket, service, assistant } = setup();
      await reachSpeaking();
      socket.fire('voice:audio-end');

      socket.fire('voice:turn', { ...TURN, isSpeechFailed: true });

      expect(service.errorKey()).toBe(`${KEY}.Error.VOICE_FAILED`);
      expect(assistant.applyVoiceTurn).toHaveBeenCalledOnce();
      expect(assistant.failVoiceTurn).not.toHaveBeenCalled();
    });

    it('a turn without the speech-failure flag shows no error', async () => {
      const { reachSpeaking, socket, service } = setup();
      await reachSpeaking();
      socket.fire('voice:audio-end');

      socket.fire('voice:turn', { ...TURN, isSpeechFailed: false });

      expect(service.errorKey()).toBeNull();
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
      const { open, socket, sockets, service, adapters, recoverForOperation, expectState } = setup({
        recovers: true,
      });
      await open('hands-free');
      socket.fire('connect_error', new Error('unauthorized'));
      await vi.waitFor(() => expect(adapters.connect).toHaveBeenCalledTimes(2));

      sockets[1].fire('connect_error', new Error('unauthorized'));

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

  describe('the default vad adapter', () => {
    it('listens for confirmed speech only: onSpeechRealStart is hooked, onSpeechStart is not', async () => {
      const { MicVAD } = await import('@ricky0123/vad-web');
      const adapters = TestBed.inject(TOOLS_ASSISTANT_VOICE_ADAPTERS);
      const onSpeechRealStart = vi.fn();
      const onSpeechEnd = vi.fn();

      await adapters.createVad({
        stream: {} as MediaStream,
        onSpeechRealStart,
        onSpeechEnd,
        onFrame: vi.fn(),
      });

      const options = vi.mocked(MicVAD.new).mock.calls[0][0] as unknown as Record<
        string,
        (...args: unknown[]) => void
      >;
      expect(options['onSpeechStart']).toBeUndefined();
      options['onSpeechRealStart']();
      expect(onSpeechRealStart).toHaveBeenCalledOnce();
      options['onSpeechEnd'](Float32Array.of(0.1));
      expect(onSpeechEnd).toHaveBeenCalledOnce();
    });
  });
});
