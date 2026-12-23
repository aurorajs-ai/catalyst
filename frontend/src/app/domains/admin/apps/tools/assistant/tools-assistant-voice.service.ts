import {
  computed,
  effect,
  inject,
  InjectionToken,
  Service,
  signal,
  untracked,
} from '@angular/core';
import type { AssistedFormRegistrationToken } from '@aurora/modules/assisted-form';
import {
  SessionRecoveryCoordinatorService,
  TokenStore,
  type RecoveryOutcome,
} from '@aurora/modules/authentication';
import {
  ToolsAssistantConversationCoverageEnum,
  type ToolsAssistantAction,
  type ToolsAssistantAnswer,
  type ToolsAssistantCitation,
  type ToolsAssistantFieldValue,
} from '@src/src/app/aurora.types';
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
import { ToolsAssistantService } from './tools-assistant.service';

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
  /**
   * Speech the VAD confirmed (it lasted its minimum speech frames), not the first sound: a cough
   * or a knock never reaches it. It is what cuts the assistant (barge-in).
   */
  onSpeechRealStart(): void;
  /** One whole phrase: Float32 mono at 16 kHz. */
  onSpeechEnd(audio: Float32Array): void;
  /** Every 16 kHz mono frame the VAD processes, speech or not. */
  onFrame(frame: Float32Array): void;
}

/** The VAD listens from creation until destroyed: the session never pauses it. */
export interface ToolsAssistantVoiceVad {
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
  async createVad({ stream, onSpeechRealStart, onSpeechEnd, onFrame }) {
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
      onSpeechRealStart,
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
] as const;
const REFUSALS = ['unauthorized', 'forbidden', 'unavailable'] as const;
const SESSION_END_REASONS = ['unauthorized', 'unavailable'] as const;

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value);

const readField = (payload: unknown, field: string): unknown =>
  typeof payload === 'object' && payload !== null
    ? (payload as Record<string, unknown>)[field]
    : undefined;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isListOf = <T>(value: unknown, guard: (item: unknown) => item is T): value is T[] =>
  Array.isArray(value) && value.every(guard);

const isNullableText = (value: unknown): value is string | null | undefined =>
  value === null || value === undefined || typeof value === 'string';

const isFieldValue = (value: unknown): value is ToolsAssistantFieldValue =>
  isRecord(value) && typeof value['field'] === 'string' && typeof value['value'] === 'string';

const isCitation = (value: unknown): value is ToolsAssistantCitation =>
  isRecord(value) &&
  typeof value['sectionId'] === 'string' &&
  typeof value['chapterId'] === 'string' &&
  typeof value['title'] === 'string';

const isAction = (value: unknown): value is ToolsAssistantAction =>
  isRecord(value) &&
  typeof value['actionId'] === 'string' &&
  typeof value['label'] === 'string' &&
  typeof value['route'] === 'string' &&
  typeof value['kind'] === 'string' &&
  isNullableText(value['tourId']) &&
  isNullableText(value['detailMode']) &&
  isListOf(value['prefill'], isFieldValue);

/**
 * Narrows a `voice:turn` payload to the answer the chat renders. The payload crosses the network,
 * so every level is checked; `null` means it is not a turn this chat can show.
 */
function toAnswer(payload: unknown): ToolsAssistantAnswer | null {
  if (!isRecord(payload)) return null;
  const { turnId, answer, coverage, citations, actions, formWrites, focusField } = payload;
  const knownCoverage = Object.values(ToolsAssistantConversationCoverageEnum).find(
    (candidate) => candidate === coverage,
  );

  if (
    typeof turnId !== 'string' ||
    typeof answer !== 'string' ||
    !knownCoverage ||
    !isListOf(citations, isCitation) ||
    !isListOf(actions, isAction) ||
    !isListOf(formWrites, isFieldValue) ||
    !isNullableText(focusField)
  ) {
    return null;
  }

  return {
    turnId,
    answer,
    coverage: knownCoverage,
    citations,
    actions,
    formWrites,
    focusField: focusField ?? null,
  };
}

/** True when the server flagged the turn: the voice failed, so the answer is whole but unheard. */
function isSpeechFailedTurn(payload: unknown): boolean {
  return isRecord(payload) && payload['isSpeechFailed'] === true;
}

/** The voice turn the server is running for this socket, from the phrase until it is stored. */
interface VoiceTurn {
  /** The form the phrase was sent from: its answer may only act on that same registration. */
  sentFrom: AssistedFormRegistrationToken | null;
  /** The transcript was shown: the chat is pending until the turn is applied or failed. */
  isQuestionOpen: boolean;
}

/** The frames of one push-to-talk hold as the single phrase the hold queue keeps. */
function joinFrames(frames: readonly Float32Array[]): Float32Array {
  const joined = new Float32Array(frames.reduce((sum, frame) => sum + frame.length, 0));
  let offset = 0;
  for (const frame of frames) {
    joined.set(frame, offset);
    offset += frame.length;
  }
  return joined;
}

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
 * Voice session of the assistant chat. The server runs the whole turn over the socket (D3): it
 * transcribes the phrase, asks the model with the context the phrase carries, and streams the
 * spoken answer sentence by sentence; the stored turn comes back as `voice:turn` and is rendered by
 * `ToolsAssistantService`, exactly like the answer to a typed question.
 *
 * Hands-free: `idle → connecting → requesting-mic → listening → processing → speaking → listening`,
 * until Stop. The VAD never pauses: confirmed speech over the assistant cuts the playback and tells
 * the server (`voice:cancel-speech`), and a phrase that ends while a turn is running is held until
 * that turn is stored (the server runs one turn per socket). Push-to-talk is one exchange per hold:
 * the release frees the mic and sends the phrase, and the session closes by itself once the audio
 * has ended and the turn is stored. Stop during a turn releases the mic and the playback at once
 * but keeps the socket until that turn arrives, so the chat never loses the answer.
 */
@Service()
export class ToolsAssistantVoiceService {
  private readonly adapters = inject(TOOLS_ASSISTANT_VOICE_ADAPTERS);
  private readonly assistant = inject(ToolsAssistantService);
  private readonly tokenStore = inject(TokenStore);
  private readonly sessionRecovery = inject(SessionRecoveryCoordinatorService);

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
  /** The turn running for the open session; `null` between turns. */
  private turn: VoiceTurn | null = null;
  /** Phrases that ended while a turn or a typed question was running, oldest first. */
  private heldPhrases: Float32Array[] = [];
  /**
   * Sockets of sessions stopped during a turn: they stay open only until that turn's `voice:turn`
   * or `voice:error`, so the chat still gets the answer. Keyed by the id of the stopped session.
   */
  private readonly lingering = new Map<
    number,
    { socket: ToolsAssistantVoiceSocket; turn: VoiceTurn }
  >();

  private audioContext: AudioContext | null = null;
  private readonly sources = new Set<AudioBufferSourceNode>();
  private nextStart = 0;
  /** The server told that the audio of the turn is complete (explicitly, or by storing the turn). */
  private audioEnded = false;
  /** The audio of the turn in flight has not been played out: set at the phrase, cleared by a cut. */
  private isPlaybackOpen = false;
  /** A TTS chunk can end mid-sample; the odd byte waits for the next chunk. */
  private carry: Uint8Array | null = null;

  constructor() {
    // A held phrase waits for the chat as well: a typed question may still be pending.
    effect(() => {
      this.assistant.isPending();
      untracked(() => this.releaseHeldPhrase());
    });
  }

  /**
   * Opens a session: connects, then asks for the mic (the refusals arrive in the handshake).
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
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
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  stop(): void {
    this.teardown(true);
  }

  /**
   * The chat is gone: nothing is left to render a turn, so every socket closes at once, the ones
   * kept for a stopped turn included.
   */
  destroy(): void {
    this.teardown(false);
    for (const { socket, turn } of this.lingering.values()) {
      if (turn.isQuestionOpen) this.assistant.failVoiceTurn();
      socket.disconnect();
    }
    this.lingering.clear();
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
        this.teardown(false);
      }
      return;
    }
    this._isRecording.set(false);
    const recorded = this.frames;
    this.frames = [];
    this.releaseCapture();
    if (recorded.every((frame) => frame.length === 0)) {
      this.teardown(false);
      return;
    }
    // Same hold as hands-free: the server runs one turn per socket and the chat one question.
    this.heldPhrases.push(joinFrames(recorded));
    this._state.set('processing');
    this.releaseHeldPhrase();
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
    // The messages that settle a turn also reach a session that was stopped during it.
    const turnGuard =
      (handler: (payload?: unknown) => void) =>
      (payload?: unknown): void => {
        if (id === this.session || this.lingering.has(id)) handler(payload);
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
    socket.on('disconnect', () => {
      if (id === this.session) this.closeWith(id, `${KEY}.SessionEnded.disconnected`);
      else this.dropLingering(id);
    });
    socket.on(
      'voice:transcript',
      turnGuard((payload) => this.onTranscript(id, readField(payload, 'text'))),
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
      'voice:turn',
      turnGuard((payload) => this.onTurn(id, payload)),
    );
    socket.on(
      'voice:error',
      turnGuard((payload) => this.onVoiceError(id, readField(payload, 'code'))),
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
        onSpeechRealStart: () => this.onSpeechRealStart(id),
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

  /**
   * Barge-in: confirmed speech of the user while the assistant processes or speaks cuts the audio
   * of the turn and tells the server to stop speaking it. Only the audio is cut: the turn goes on
   * and is stored whole.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private onSpeechRealStart(id: number): void {
    if (id !== this.session || this._mode() !== 'hands-free') return;
    const state = this._state();
    if (state !== 'processing' && state !== 'speaking') return;

    this.stopPlayback();
    this.isPlaybackOpen = false;
    this.socket?.emit('voice:cancel-speech');
    this._state.set('listening');
  }

  /**
   * A phrase at its natural pause. It is sent at once when nothing is running, otherwise it waits
   * its turn: the server runs one turn per socket and answers a second phrase with `BUSY`.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private onSpeechEnd(id: number, audio: Float32Array): void {
    if (id !== this.session || this._mode() !== 'hands-free') return;
    if (audio.length >= MAX_PHRASE_SAMPLES) {
      // The VAD keeps listening: the turn never started.
      this._errorKey.set(`${KEY}.Error.PHRASE_TOO_LONG`);
      return;
    }
    this.heldPhrases.push(audio);
    this._state.set('processing');
    this.releaseHeldPhrase();
  }

  /** Sends the oldest held phrase once no turn and no typed question is running. */
  private releaseHeldPhrase(): void {
    if (this.turn || this.heldPhrases.length === 0 || this.assistant.isPending()) return;
    const audio = this.heldPhrases.shift();
    if (audio) this.sendPhrase([audio]);
  }

  private onFrame(id: number, frame: Float32Array): void {
    // The VAD hands out a reused buffer; keep a copy.
    if (id !== this.session || !this._isRecording()) return;
    this.frames.push(frame.slice());
    this.recordedSamples += frame.length;
    if (this.recordedSamples >= MAX_PHRASE_SAMPLES)
      this.closeWith(id, `${KEY}.Error.PHRASE_TOO_LONG`);
  }

  /**
   * The phrase carries the context a typed question sends, taken now: the conversation, the route,
   * the form snapshot and the screen context. The account and the permissions are the server's.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-005
   * @rule BR-TOOLS-ASSISTANT-USAGE-006
   */
  private sendPhrase(frames: readonly Float32Array[]): void {
    const context = this.assistant.captureAskContext();
    this.turn = { sentFrom: context.sentFrom, isQuestionOpen: false };
    this.isPlaybackOpen = true;
    this._state.set('processing');
    this.socket?.emit('voice:phrase', {
      audio: toPcm16(frames),
      lang: context.lang,
      conversationId: context.conversationId,
      route: context.route,
      ...(context.form ? { form: context.form } : {}),
      ...(context.screen ? { screen: context.screen } : {}),
    });
  }

  /**
   * The transcript of the phrase of turn `id`: the chat shows it as the user message. An empty one
   * ends the turn (the server asks nothing and sends no turn).
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-011
   */
  private onTranscript(id: number, text: unknown): void {
    const turn = this.turnOf(id);
    if (!turn || turn.isQuestionOpen) return;
    const question = typeof text === 'string' ? text.trim() : '';
    if (!question) {
      this.endTurn(id);
      return;
    }
    turn.isQuestionOpen = true;
    this.assistant.openVoiceQuestion(question);
  }

  /** The stored turn of turn `id`: rendered like a typed answer, against the form it was sent from. */
  private onTurn(id: number, payload: unknown): void {
    const turn = this.turnOf(id);
    if (!turn) return;

    const answer = toAnswer(payload);
    if (turn.isQuestionOpen) {
      if (answer) this.assistant.applyVoiceTurn(answer, turn.sentFrom);
      else this.assistant.failVoiceTurn();
    }
    if ((!answer || isSpeechFailedTurn(payload)) && id === this.session) {
      this._errorKey.set(`${KEY}.Error.VOICE_FAILED`);
    }

    if (id !== this.session) {
      this.closeLingering(id);
      return;
    }
    this.turn = null;
    // The server speaks before it stores: a stored turn means no more audio is coming. Skipped
    // after a cut, when the playback of this turn is already over.
    if (this.isPlaybackOpen) {
      this.audioEnded = true;
      this.finishPlaybackIfDone();
    }
    this.afterTurnEnds();
  }

  private onAudio(payload: unknown): void {
    if (!this.isPlaybackOpen) return;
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
    // Each chunk starts where the previous one ends, across sentences: one timeline per turn.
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
    if (!this.isPlaybackOpen) return;
    this.audioEnded = true;
    this.finishPlaybackIfDone();
  }

  /** The audio of the turn is complete and played out: hands-free listens, push-to-talk may close. */
  private finishPlaybackIfDone(): void {
    if (!this.isPlaybackOpen || !this.audioEnded || this.sources.size > 0) return;
    this.stopPlayback();
    this.isPlaybackOpen = false;
    if (this._mode() === 'hands-free') this._state.set('listening');
    this.afterTurnEnds();
  }

  private onVoiceError(id: number, code: unknown): void {
    if (id !== this.session) {
      const entry = this.lingering.get(id);
      if (entry?.turn.isQuestionOpen) this.assistant.failVoiceTurn();
      this.closeLingering(id);
      return;
    }
    if (this._state() === 'idle') return;
    this._errorKey.set(`${KEY}.Error.${isOneOf(ERROR_CODES, code) ? code : 'VOICE_FAILED'}`);

    // An error that arrives after its turn leaves the turn as it is.
    if (!this.turn) return;
    if (this.turn.isQuestionOpen) this.assistant.failVoiceTurn();
    this.endTurn(id);
  }

  /** The turn of the open session is over without a stored answer to show. */
  private endTurn(id: number): void {
    if (id !== this.session) {
      this.closeLingering(id);
      return;
    }
    this.turn = null;
    this.stopPlayback();
    this.isPlaybackOpen = false;
    this.afterTurnEnds();
  }

  /**
   * Hands-free: listens again and sends what was held. Push-to-talk: closes once the audio has
   * played out and the turn is stored.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private afterTurnEnds(): void {
    if (this._mode() === 'push-to-talk') {
      if (!this.turn && !this.isPlaybackOpen && this.heldPhrases.length === 0) {
        this.teardown(false);
      }
      return;
    }
    if (this.turn) return;
    if (this._state() === 'processing' && this.heldPhrases.length === 0 && !this.isPlaybackOpen) {
      this._state.set('listening');
    }
    this.releaseHeldPhrase();
  }

  private turnOf(id: number): VoiceTurn | null {
    return id === this.session ? this.turn : (this.lingering.get(id)?.turn ?? null);
  }

  private closeLingering(id: number): void {
    const entry = this.lingering.get(id);
    this.lingering.delete(id);
    entry?.socket.disconnect();
  }

  /** The connection of a stopped session dropped before its turn arrived: nothing will render it. */
  private dropLingering(id: number): void {
    const entry = this.lingering.get(id);
    if (!entry) return;
    this.lingering.delete(id);
    if (entry.turn.isQuestionOpen) this.assistant.failVoiceTurn();
  }

  private closeWith(id: number, errorKey: string): void {
    if (id !== this.session) return;
    this.teardown(false);
    this._errorKey.set(errorKey);
  }

  /**
   * Closes the session. A turn in flight keeps its socket (`keepTurn`) until it is stored, so Stop
   * never loses the answer; any other close drops the question the turn had opened.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-010
   */
  private teardown(keepTurn: boolean): void {
    const { socket, turn } = this;
    const id = this.session;
    this.session++;
    this.socket = null;
    if (socket && turn && keepTurn) {
      // Only the speech is cut: the turn is still stored and rendered, but the paid voice provider
      // must not synthesize sentences nobody will hear.
      socket.emit('voice:cancel-speech');
      this.lingering.set(id, { socket, turn });
    } else {
      if (turn?.isQuestionOpen) this.assistant.failVoiceTurn();
      socket?.disconnect();
    }
    this.turn = null;
    this.releaseCapture();
    this.stopPlayback();
    this.isPlaybackOpen = false;
    this.frames = [];
    this.heldPhrases = [];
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
}
