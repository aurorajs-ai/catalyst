import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { describeSpeechToTextContract } from '@app/tools/assistant-voice/domain/testing/index.js';
import { ToolsElevenLabsSpeechToTextService } from './tools-elevenlabs-speech-to-text.service.js';

// The SDK is mocked at its boundary: the client constructor and the realtime connection it hands
// back. The enums carry the SDK's real string values. No network is reached.
const sdk = vi.hoisted(() => ({ client: vi.fn(), connect: vi.fn() }));

vi.mock('@elevenlabs/elevenlabs-js', () => ({
  ElevenLabsClient: sdk.client,
  AudioFormat: { PCM_16000: 'pcm_16000' },
  CommitStrategy: { MANUAL: 'manual' },
  RealtimeEvents: {
    SESSION_STARTED: 'session_started',
    PARTIAL_TRANSCRIPT: 'partial_transcript',
    COMMITTED_TRANSCRIPT: 'committed_transcript',
    ERROR: 'error',
    CLOSE: 'close',
  },
}));

const API_KEY_ENV = 'ELEVENLABS_API_KEY';
const FICTITIOUS_API_KEY = 'xi-fictitious-0000';

type Listener = (payload?: unknown) => void;

/** A realtime connection whose server behavior is scripted per test. */
class FakeConnection {
  private readonly listeners = new Map<string, Listener[]>();
  readonly sent: string[] = [];
  readonly calls: string[] = [];
  readonly close = vi.fn(() => {
    this.calls.push('close');
  });

  constructor(private readonly onCommit: (connection: FakeConnection) => void) {}

  on(event: string, listener: Listener): void {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
  }

  off(): void {}

  send(data: { audioBase64: string }): void {
    this.calls.push('send');
    this.sent.push(data.audioBase64);
  }

  commit(): void {
    this.calls.push('commit');
    this.onCommit(this);
  }

  emit(event: string, payload?: unknown): void {
    for (const listener of this.listeners.get(event) ?? []) listener(payload);
  }

  /** The provider opens the session after the caller had the connection and attached listeners. */
  startSession(): void {
    setTimeout(() => this.emit('session_started', { message_type: 'session_started' }), 0);
  }
}

const committed = (text: unknown) => ({ message_type: 'committed_transcript', text });

let connection: FakeConnection;

function useConnection(onCommit: (connection: FakeConnection) => void): void {
  connection = new FakeConnection(onCommit);
  sdk.connect.mockImplementation(() => {
    connection.startSession();
    return Promise.resolve(connection);
  });
}

describe('ToolsElevenLabsSpeechToTextService', () => {
  const originalApiKey = process.env[API_KEY_ENV];
  const service = () => new ToolsElevenLabsSpeechToTextService();
  const phrase = (seconds: number) => new Uint8Array(16_000 * 2 * seconds);

  beforeEach(() => {
    process.env[API_KEY_ENV] = FICTITIOUS_API_KEY;
    sdk.client.mockReset();
    sdk.connect.mockReset();
    sdk.client.mockImplementation(function () {
      return { speechToText: { realtime: { connect: sdk.connect } } };
    });
    useConnection((c) => c.emit('committed_transcript', committed('hello there')));
  });

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env[API_KEY_ENV];
    else process.env[API_KEY_ENV] = originalApiKey;
  });

  describeSpeechToTextContract((scenario) => {
    if (scenario.kind === 'missing-configuration') {
      process.env[API_KEY_ENV] = '  ';
    } else if (scenario.kind === 'provider-failure') {
      useConnection((c) =>
        c.emit('error', { message_type: 'quota_exceeded', error: scenario.providerText }),
      );
    } else {
      useConnection((c) => c.emit('committed_transcript', committed(scenario.text)));
    }
    return service();
  });

  it('opens Scribe realtime with the fixed model, pcm_16000 and manual commit', async () => {
    await service().transcribe({ audio: phrase(1), lang: 'es-ES' });

    expect(sdk.connect).toHaveBeenCalledWith({
      modelId: 'scribe_v2_realtime',
      audioFormat: 'pcm_16000',
      sampleRate: 16_000,
      commitStrategy: 'manual',
      languageCode: 'es',
    });
  });

  it('sends the whole phrase, then commits, then closes', async () => {
    const audio = Uint8Array.from({ length: 16_000 * 2 * 2 + 10 }, (_, index) => index % 251);

    await service().transcribe({ audio, lang: 'en' });

    const sentBytes = Buffer.concat(connection.sent.map((chunk) => Buffer.from(chunk, 'base64')));
    expect(Array.from(sentBytes)).toEqual(Array.from(audio));
    expect(connection.sent.length).toBeGreaterThan(1);
    expect(connection.calls.at(-2)).toBe('commit');
    expect(connection.calls.at(-1)).toBe('close');
    expect(connection.calls.filter((call) => call === 'commit')).toHaveLength(1);
  });

  it('resolves on the committed transcript and ignores partial events', async () => {
    useConnection((c) => {
      c.emit('partial_transcript', { message_type: 'partial_transcript', text: 'hel' });
      c.emit('committed_transcript', committed('hello there'));
    });

    expect(await service().transcribe({ audio: phrase(1), lang: 'en' })).toEqual({
      text: 'hello there',
    });
  });

  it('ignores a committed event whose payload is not a transcript and waits for a valid one', async () => {
    useConnection((c) => {
      c.emit('committed_transcript', committed(42));
      c.emit('committed_transcript', null);
      c.emit('committed_transcript', committed('valid'));
    });

    expect(await service().transcribe({ audio: phrase(1), lang: 'en' })).toEqual({ text: 'valid' });
  });

  it('fails as a voice error when the connection closes before a transcript arrives', async () => {
    useConnection((c) => c.emit('close'));

    await expect(service().transcribe({ audio: phrase(1), lang: 'en' })).rejects.toBeInstanceOf(
      ToolsAssistantVoiceError,
    );
    expect(connection.close).toHaveBeenCalledTimes(1);
  });

  it('closes the connection when the provider reports an error', async () => {
    useConnection((c) => c.emit('error', new Error('socket hang up')));

    await expect(service().transcribe({ audio: phrase(1), lang: 'en' })).rejects.toBeInstanceOf(
      ToolsAssistantVoiceError,
    );
    expect(connection.close).toHaveBeenCalledTimes(1);
  });

  it('closes the connection after a successful transcript', async () => {
    await service().transcribe({ audio: phrase(1), lang: 'en' });

    expect(connection.close).toHaveBeenCalledTimes(1);
  });

  it('maps a failing connect to a voice error without provider text', async () => {
    sdk.connect.mockRejectedValue(new Error('invalid key sk-leak'));

    const error = await service()
      .transcribe({ audio: phrase(1), lang: 'en' })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
    expect((error as Error).message).not.toContain('sk-leak');
  });

  it('does not send an empty phrase to the provider', async () => {
    const result = await service().transcribe({ audio: new Uint8Array(0), lang: 'en' });

    expect(result).toEqual({ text: '' });
    expect(sdk.connect).not.toHaveBeenCalled();
  });

  it('reads the key on every call', async () => {
    process.env[API_KEY_ENV] = 'key-one';
    await service().transcribe({ audio: phrase(1), lang: 'en' });
    process.env[API_KEY_ENV] = 'key-two';
    await service().transcribe({ audio: phrase(1), lang: 'en' });

    expect(sdk.client.mock.calls.map((args: unknown[]) => args[0])).toEqual([
      { apiKey: 'key-one' },
      { apiKey: 'key-two' },
    ]);
  });

  it('reads the key at call time even for an instance created earlier', async () => {
    const instance = service();
    process.env[API_KEY_ENV] = 'key-late';

    await instance.transcribe({ audio: phrase(1), lang: 'en' });

    expect(sdk.client).toHaveBeenCalledWith({ apiKey: 'key-late' });
  });

  it.each([undefined, ''])(
    'names ELEVENLABS_API_KEY and calls no provider when the key is %j',
    async (value) => {
      if (value === undefined) delete process.env[API_KEY_ENV];
      else process.env[API_KEY_ENV] = value;

      await expect(service().transcribe({ audio: phrase(1), lang: 'en' })).rejects.toThrowError(
        API_KEY_ENV,
      );
      expect(sdk.client).not.toHaveBeenCalled();
      expect(sdk.connect).not.toHaveBeenCalled();
    },
  );
});
