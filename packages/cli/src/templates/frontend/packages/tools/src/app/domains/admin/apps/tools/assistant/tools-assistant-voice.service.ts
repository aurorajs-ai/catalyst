import {
  computed,
  effect,
  inject,
  InjectionToken,
  Service,
  signal,
  untracked,
} from '@angular/core';
import {
  SessionRecoveryCoordinatorService,
  TokenStore,
  type RecoveryOutcome,
} from '@aurora/modules/authentication';
import { TranslocoService } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { firstValueFrom } from 'rxjs';
import {
  TOOLS_ASSISTANT_VAD_ASSET_FOLDER,
  TOOLS_ASSISTANT_VAD_MODEL,
} from './tools-assistant-voice-assets';
import {
  createVoiceLevelMeter,
  VOICE_LEVEL_DOT,
  type VoiceLevelMeter,
  type VoiceLevels,
} from './tools-assistant-voice-level';
import { ToolsAssistantService, type ToolsAssistantMessage } from './tools-assistant.service';

export type ToolsAssistantVoiceState =
  'idle' | 'connecting' | 'requesting-mic' | 'listening' | 'processing' | 'speaking';

export type ToolsAssistantVoiceMode = 'push-to-talk' | 'hands-free';

/** What the service needs from the Socket.IO client: events in, events out, close. */
export interface ToolsAssistantVoiceSocket {
  on(event: string, handler: (payload?: unknown) => void): void;
  emit(event: string, payload?: unknown): void;
  disconnect(): void;
}

export interface ToolsAssistantVoiceVadOptions {
  /** The one mic stream of the session; the VAD must not open or stop its own. */
  stream: MediaStream;
  /** One whole phrase: Float32 mono at 16 kHz. */
  onSpeechEnd(audio: Float32Array): void;
  /** Every 16 kHz mono frame the VAD processes, speech or not. */
  onFrame(frame: Float32Array): void;
}

export interface ToolsAssistantVoiceVad {
  start(): Promise<void>;
  pause(): Promise<void>;
  destroy(): Promise<void>;
}

/** Browser and third-party edges, replaceable in tests. */
export interface ToolsAssistantVoiceAdapters {
  connect(url: string, token: string): Promise<ToolsAssistantVoiceSocket>;
  getUserMedia(): Promise<MediaStream>;
  /** Resolves with a VAD already listening. */
  createVad(options: ToolsAssistantVoiceVadOptions): Promise<ToolsAssistantVoiceVad>;
  createAudioContext(): AudioContext;
  /** Measures the mic level of the session's stream; it must not open a capture of its own. */
  createLevelMeter(stream: MediaStream): VoiceLevelMeter;
}

// Both libraries are imported on demand: onnxruntime-web is megabytes and only a voice session
// needs it or the socket.
const DEFAULT_ADAPTERS: ToolsAssistantVoiceAdapters = {
  async connect(url, token) {
    const { io } = await import('socket.io-client');
    // `reconnection: false`: a reconnect would reuse a token the server may have revoked, and a
    // dropped session is shown to the user, who starts a new one.
    const socket = io(url, { auth: { token }, transports: ['websocket'], reconnection: false });
    return {
      on: (event, handler) => void socket.on(event, handler),
      emit: (event, payload) => void socket.emit(event, payload),
      disconnect: () => void socket.disconnect(),
    };
  },
  getUserMedia: () =>
    navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    }),
  async createVad({ stream, onSpeechEnd, onFrame }) {
    const { MicVAD } = await import('@ricky0123/vad-web');
    const assets = new URL(`${TOOLS_ASSISTANT_VAD_ASSET_FOLDER}/`, document.baseURI).href;
    return MicVAD.new({
      model: TOOLS_ASSISTANT_VAD_MODEL,
      baseAssetPath: assets,
      onnxWASMBasePath: assets,
      getStream: () => Promise.resolve(stream),
      // The defaults stop the tracks on pause and ask the browser for a new stream on resume;
      // the session owns the one stream and releases it only on Stop.
      pauseStream: () => Promise.resolve(),
      resumeStream: () => Promise.resolve(stream),
      onSpeechEnd,
      onFrameProcessed: (_probabilities, frame) => onFrame(frame),
    });
  },
  createAudioContext: () => new AudioContext(),
  createLevelMeter: (stream) => createVoiceLevelMeter(stream),
};

export const TOOLS_ASSISTANT_VOICE_ADAPTERS = new InjectionToken<ToolsAssistantVoiceAdapters>(
  'TOOLS_ASSISTANT_VOICE_ADAPTERS',
  { providedIn: 'root', factory: () => DEFAULT_ADAPTERS },
);

const NAMESPACE = 'tools-assistant-voice';
const KEY = 'tools.assistant.Voice';
const PLAYBACK_SAMPLE_RATE = 24_000;
/**
 * The gateway rejects a connection whose frame passes ~30.5 s of PCM16 (1009), which the user
 * would see as a lost connection: a phrase is capped here, before it is sent.
 */
const MAX_PHRASE_SECONDS = 30;
const VAD_SAMPLE_RATE = 16_000;
const MAX_PHRASE_SAMPLES = MAX_PHRASE_SECONDS * VAD_SAMPLE_RATE;
const DOTS: VoiceLevels = [VOICE_LEVEL_DOT, VOICE_LEVEL_DOT, VOICE_LEVEL_DOT];

const ERROR_CODES = [
  'INVALID_PAYLOAD',
  'PHRASE_INVALID',
  'PHRASE_TOO_LONG',
  'BUSY',
  'TURN_NOT_FOUND',
  'VOICE_FAILED',
] as const;
const REFUSALS = ['unauthorized', 'forbidden', 'unavailable'] as const;
const SESSION_END_REASONS = ['unauthorized', 'unavailable'] as const;

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

const readField = (payload: unknown, field: string): unknown =>
  typeof payload === 'object' && payload !== null
    ? (payload as Record<string, unknown>)[field]
    : undefined;

/** Float32 [-1, 1] frames to one PCM16 little-endian buffer, as the gateway expects. */
function toPcm16(frames: readonly Float32Array[]): Uint8Array {
  const total = frames.reduce((sum, frame) => sum + frame.length, 0);
  const bytes = new Uint8Array(total * 2);
  const view = new DataView(bytes.buffer);
  let index = 0;
  for (const frame of frames) {
    for (const sample of frame) {
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(index * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      index++;
    }
  }
  return bytes;
}

function toBytes(payload: unknown): Uint8Array | null {
  if (payload instanceof ArrayBuffer) return new Uint8Array(payload);
  if (ArrayBuffer.isView(payload)) {
    return new Uint8Array(payload.buffer, payload.byteOffset, payload.byteLength);
  }
  return null;
}

/**
 * Voice session of the assistant chat. The server only transcribes and speaks (D2): the
 * transcript goes through the existing `ToolsAssistantService.ask`, which already shows it as the
 * user message, and the answer's stored turn is then read aloud with `voice:speak`.
 *
 * Hands-free: `idle → connecting → requesting-mic → listening → processing → speaking → listening`,
 * until Stop (`stop()`), which leaves any state for `idle` and releases the connection, the mic,
 * the VAD and the playback. Push-to-talk is one exchange per hold: the session opens with the hold,
 * the release frees the mic and sends the phrase, and the session closes by itself when the turn
 * ends (`speaking → idle`).
 */
@Service()
export class ToolsAssistantVoiceService {
  private readonly adapters = inject(TOOLS_ASSISTANT_VOICE_ADAPTERS);
  private readonly assistant = inject(ToolsAssistantService);
  private readonly tokenStore = inject(TokenStore);
  private readonly sessionRecovery = inject(SessionRecoveryCoordinatorService);
  private readonly transloco = inject(TranslocoService);

  private readonly _state = signal<ToolsAssistantVoiceState>('idle');
  private readonly _mode = signal<ToolsAssistantVoiceMode>('hands-free');
  private readonly _isRecording = signal(false);
  private readonly _errorKey = signal<string | null>(null);
  private readonly _meter = signal<VoiceLevelMeter | null>(null);

  readonly state = this._state.asReadonly();
  readonly mode = this._mode.asReadonly();
  /** Push-to-talk: the button is held and audio is being captured. */
  readonly isRecording = this._isRecording.asReadonly();
  /** Translation key of the last failure; cleared when a session opens. */
  readonly errorKey = this._errorKey.asReadonly();
  readonly isActive = computed(() => this._state() !== 'idle');
  /**
   * Column heights of the level indicator. The mic is measured only while the user can be heard:
   * hands-free while listening, push-to-talk while recording; any other time it rests as dots.
   */
  readonly levels = computed<VoiceLevels>(() => {
    const meter = this._meter();
    if (!meter || this._state() !== 'listening') return DOTS;
    return this._mode() === 'hands-free' || this._isRecording() ? meter.levels() : DOTS;
  });

  /** Identifies the open session: every async continuation compares it, so Stop cancels them. */
  private session = 0;
  private socket: ToolsAssistantVoiceSocket | null = null;
  private stream: MediaStream | null = null;
  private vad: ToolsAssistantVoiceVad | null = null;
  private frames: Float32Array[] = [];
  private recordedSamples = 0;
  /** Set while the transcript is with `ask`: where its answer will appear in the messages. */
  private awaiting: { baseline: number } | null = null;
  /** A transcript that arrived while an earlier ask was in flight: `ask` would drop it. */
  private deferredQuestion: string | null = null;

  private audioContext: AudioContext | null = null;
  private readonly sources = new Set<AudioBufferSourceNode>();
  private nextStart = 0;
  private audioEnded = false;
  /** A TTS chunk can end mid-sample; the odd byte waits for the next chunk. */
  private carry: Uint8Array | null = null;

  constructor() {
    effect(() => {
      const isPending = this.assistant.isPending();
      const messages = this.assistant.messages();
      untracked(() => this.onAskSettled(isPending, messages));
    });
  }

  /**
   * Opens a session: connects, then asks for the mic (the refusals arrive in the handshake).
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   */
  async start(mode: ToolsAssistantVoiceMode): Promise<void> {
    if (this._state() !== 'idle') return;
    const id = ++this.session;
    this._mode.set(mode);
    this._errorKey.set(null);
    this._state.set('connecting');

    await this.openSocket(id, true);
  }

  /** Connects with the access token held right now; `canRetry` allows one refresh-and-retry. */
  private async openSocket(id: number, canRetry: boolean): Promise<void> {
    // The identity the handshake token belongs to: the coordinator refuses to recover across a change.
    const generation = this.tokenStore.identityGeneration();
    let socket: ToolsAssistantVoiceSocket;
    try {
      const url = `${new URL(environment.api.rest).origin}/${NAMESPACE}`;
      socket = await this.adapters.connect(url, this.tokenStore.accessToken());
    } catch {
      this.closeWith(id, `${KEY}.Error.CONNECTION_FAILED`);
      return;
    }
    if (id !== this.session) {
      socket.disconnect();
      return;
    }
    this.socket = socket;
    this.listenToSocket(socket, id, canRetry, generation);
  }

  /**
   * The handshake used a stored token that may have expired while the user was idle: the app's
   * session recovery refreshes it and, on a terminal failure, signs out and navigates to sign-in
   * itself. Only its `retry` outcome reconnects, once, with the new token.
   */
  private async refreshAndReconnect(
    id: number,
    refused: ToolsAssistantVoiceSocket,
    generation: number,
  ): Promise<void> {
    refused.disconnect();
    this.socket = null;
    let outcome: RecoveryOutcome = 'terminate';
    try {
      outcome = await firstValueFrom(this.sessionRecovery.recoverForOperation(generation));
    } catch {
      outcome = 'terminate';
    }
    if (id !== this.session) return;
    if (outcome !== 'retry') {
      this.closeWith(id, `${KEY}.Refused.unauthorized`);
      return;
    }
    await this.openSocket(id, false);
  }

  /**
   * Stop, from any state.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   */
  stop(): void {
    this.teardown();
  }

  /** Push-to-talk: the button went down. */
  startRecording(): void {
    if (this._mode() !== 'push-to-talk' || this._state() !== 'listening' || this._isRecording()) {
      return;
    }
    this.frames = [];
    this.recordedSamples = 0;
    this._isRecording.set(true);
  }

  /**
   * Push-to-talk: the button went up. The mic is released at once; what was recorded goes as one
   * phrase. Released before recording could begin, or with nothing recorded, the session closes.
   */
  stopRecording(): void {
    if (this._mode() !== 'push-to-talk') return;
    if (!this._isRecording()) {
      const state = this._state();
      if (state === 'connecting' || state === 'requesting-mic' || state === 'listening') {
        this.teardown();
      }
      return;
    }
    this._isRecording.set(false);
    const recorded = this.frames;
    this.frames = [];
    this.releaseCapture();
    if (recorded.every((frame) => frame.length === 0)) {
      this.teardown();
      return;
    }
    this.sendPhrase(recorded);
  }

  private listenToSocket(
    socket: ToolsAssistantVoiceSocket,
    id: number,
    canRetry: boolean,
    generation: number,
  ): void {
    const guard =
      (handler: (payload?: unknown) => void) =>
      (payload?: unknown): void => {
        if (id === this.session) handler(payload);
      };

    socket.on(
      'connect',
      guard(() => void this.onConnected(id)),
    );
    socket.on(
      'connect_error',
      guard((error) => {
        const reason = readField(error, 'message');
        if (reason === 'unauthorized' && canRetry) {
          void this.refreshAndReconnect(id, socket, generation);
          return;
        }
        this.closeWith(
          id,
          isOneOf(REFUSALS, reason) ? `${KEY}.Refused.${reason}` : `${KEY}.Error.CONNECTION_FAILED`,
        );
      }),
    );
    socket.on(
      'disconnect',
      guard(() => this.closeWith(id, `${KEY}.SessionEnded.disconnected`)),
    );
    socket.on(
      'voice:transcript',
      guard((payload) => this.onTranscript(readField(payload, 'text'))),
    );
    socket.on(
      'voice:audio',
      guard((payload) => this.onAudio(payload)),
    );
    socket.on(
      'voice:audio-end',
      guard(() => this.onAudioEnd()),
    );
    socket.on(
      'voice:error',
      guard((payload) => this.onVoiceError(readField(payload, 'code'))),
    );
    socket.on(
      'voice:session-ended',
      guard((payload) => {
        const reason = readField(payload, 'reason');
        this.closeWith(
          id,
          `${KEY}.SessionEnded.${isOneOf(SESSION_END_REASONS, reason) ? reason : 'disconnected'}`,
        );
      }),
    );
  }

  private async onConnected(id: number): Promise<void> {
    // The browser may be showing its permission prompt: the user must see what it waits for.
    this._state.set('requesting-mic');
    let stream: MediaStream;
    try {
      stream = await this.adapters.getUserMedia();
    } catch {
      this.closeWith(id, `${KEY}.Error.MIC_DENIED`);
      return;
    }
    if (id !== this.session) {
      this.release(stream);
      return;
    }
    this.stream = stream;
    this._meter.set(this.adapters.createLevelMeter(stream));

    let vad: ToolsAssistantVoiceVad;
    try {
      vad = await this.adapters.createVad({
        stream,
        onSpeechEnd: (audio) => this.onSpeechEnd(id, audio),
        onFrame: (frame) => this.onFrame(id, frame),
      });
    } catch {
      this.closeWith(id, `${KEY}.Error.VAD_FAILED`);
      return;
    }
    if (id !== this.session) {
      this.destroyVad(vad);
      return;
    }
    this.vad = vad;
    this._state.set('listening');
  }

  private onSpeechEnd(id: number, audio: Float32Array): void {
    if (id !== this.session || this._mode() !== 'hands-free' || this._state() !== 'listening') {
      return;
    }
    if (audio.length >= MAX_PHRASE_SAMPLES) {
      // The VAD keeps listening: the turn never started.
      this._errorKey.set(`${KEY}.Error.PHRASE_TOO_LONG`);
      return;
    }
    void this.vad?.pause();
    this.sendPhrase([audio]);
  }

  private onFrame(id: number, frame: Float32Array): void {
    // The VAD hands out a reused buffer; keep a copy.
    if (id !== this.session || !this._isRecording()) return;
    this.frames.push(frame.slice());
    this.recordedSamples += frame.length;
    if (this.recordedSamples >= MAX_PHRASE_SAMPLES)
      this.closeWith(id, `${KEY}.Error.PHRASE_TOO_LONG`);
  }

  private sendPhrase(frames: readonly Float32Array[]): void {
    this._state.set('processing');
    this.socket?.emit('voice:phrase', { audio: toPcm16(frames), lang: this.lang() });
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-008
   */
  private onTranscript(text: unknown): void {
    if (this._state() !== 'processing' || this.awaiting || this.deferredQuestion) return;
    const question = typeof text === 'string' ? text.trim() : '';
    if (!question) {
      this.finishTurn();
      return;
    }
    if (this.assistant.isPending()) {
      this.deferredQuestion = question;
      return;
    }
    this.askQuestion(question);
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-008
   */
  private askQuestion(question: string): void {
    this.awaiting = { baseline: this.assistant.messages().length };
    // `ask` shows the question as the user message before anything else, then answers.
    this.assistant.ask(question);
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-009
   */
  private onAskSettled(isPending: boolean, messages: readonly ToolsAssistantMessage[]): void {
    if (this.deferredQuestion && !isPending && this._state() === 'processing') {
      // The earlier ask has settled: its answer is not the spoken question's, so the baseline is
      // taken only now.
      const question = this.deferredQuestion;
      this.deferredQuestion = null;
      this.askQuestion(question);
      return;
    }
    const awaiting = this.awaiting;
    if (!awaiting || isPending || this._state() !== 'processing') return;
    this.awaiting = null;

    const answer = messages
      .slice(awaiting.baseline)
      .reverse()
      .find((message) => message.role === 'assistant' && message.turnId !== null);
    if (!answer?.turnId) {
      this.finishTurn();
      return;
    }
    this.socket?.emit('voice:speak', { turnId: answer.turnId, lang: this.lang() });
  }

  private onAudio(payload: unknown): void {
    const state = this._state();
    if (state !== 'processing' && state !== 'speaking') return;
    const incoming = toBytes(payload);
    if (!incoming) return;

    const bytes = new Uint8Array((this.carry?.length ?? 0) + incoming.length);
    if (this.carry) bytes.set(this.carry);
    bytes.set(incoming, this.carry?.length ?? 0);
    const usable = bytes.length - (bytes.length % 2);
    this.carry = bytes.length > usable ? bytes.slice(usable) : null;
    if (usable === 0) return;

    const view = new DataView(bytes.buffer);
    const samples = new Float32Array(usable / 2);
    for (let i = 0; i < samples.length; i++) samples[i] = view.getInt16(i * 2, true) / 0x8000;

    const context = (this.audioContext ??= this.adapters.createAudioContext());
    const buffer = context.createBuffer(1, samples.length, PLAYBACK_SAMPLE_RATE);
    buffer.copyToChannel(samples, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const startAt = Math.max(context.currentTime, this.nextStart);
    source.start(startAt);
    this.nextStart = startAt + samples.length / PLAYBACK_SAMPLE_RATE;
    this.sources.add(source);
    source.onended = () => {
      this.sources.delete(source);
      this.finishPlaybackIfDone();
    };
    this._state.set('speaking');
  }

  private onAudioEnd(): void {
    this.audioEnded = true;
    this.finishPlaybackIfDone();
  }

  private finishPlaybackIfDone(): void {
    const state = this._state();
    if (!this.audioEnded || this.sources.size > 0) return;
    if (state !== 'processing' && state !== 'speaking') return;
    this.stopPlayback();
    this.finishTurn();
  }

  private onVoiceError(code: unknown): void {
    const state = this._state();
    if (state === 'idle') return;
    this._errorKey.set(`${KEY}.Error.${isOneOf(ERROR_CODES, code) ? code : 'VOICE_FAILED'}`);
    // A failed step ends that turn; only push-to-talk closes the session with it.
    if (state === 'processing' || state === 'speaking') {
      this.stopPlayback();
      this.finishTurn();
    }
  }

  /**
   * Hands-free: back to `listening`, resuming the VAD paused at the phrase end. Push-to-talk: closes.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   */
  private finishTurn(): void {
    if (this._mode() === 'push-to-talk') {
      this.teardown();
      return;
    }
    this._state.set('listening');
    void this.vad?.start();
  }

  private closeWith(id: number, errorKey: string): void {
    if (id !== this.session) return;
    this.teardown();
    this._errorKey.set(errorKey);
  }

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-007
   */
  private teardown(): void {
    this.session++;
    this.socket?.disconnect();
    this.socket = null;
    this.releaseCapture();
    this.stopPlayback();
    this.frames = [];
    this.awaiting = null;
    this.deferredQuestion = null;
    this._isRecording.set(false);
    this._state.set('idle');
  }

  private releaseCapture(): void {
    if (this.vad) this.destroyVad(this.vad);
    this.vad = null;
    this._meter()?.destroy();
    this._meter.set(null);
    if (this.stream) this.release(this.stream);
    this.stream = null;
  }

  private stopPlayback(): void {
    for (const source of this.sources) {
      source.onended = null;
      source.stop();
    }
    this.sources.clear();
    void this.audioContext?.close();
    this.audioContext = null;
    this.nextStart = 0;
    this.audioEnded = false;
    this.carry = null;
  }

  private release(stream: MediaStream): void {
    stream.getTracks().forEach((track) => track.stop());
  }

  private destroyVad(vad: ToolsAssistantVoiceVad): void {
    // Best effort on the way out: the mic is released by its tracks, so a failed destroy has no
    // consequence the user could act on.
    vad.destroy().catch(() => undefined);
  }

  private lang(): string {
    return this.transloco.getActiveLang();
  }
}
