import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { describeTextToSpeechContract } from '@app/tools/assistant-voice/domain/testing/index.js';
import { ToolsElevenLabsTextToSpeechService } from './tools-elevenlabs-text-to-speech.service.js';

// The SDK is mocked at its boundary: the client constructor and the stream call. No network is reached.
const sdk = vi.hoisted(() => ({ client: vi.fn(), stream: vi.fn() }));

vi.mock('@elevenlabs/elevenlabs-js', () => ({ ElevenLabsClient: sdk.client }));

const API_KEY_ENV = 'ELEVENLABS_API_KEY';
const VOICE_KEY = 'tools.assistant.voiceId';
const FICTITIOUS_API_KEY = 'xi-fictitious-0000';
const FICTITIOUS_VOICE = 'voice-fictitious-id';

const streamOf = (chunks: unknown[]): ReadableStream<unknown> =>
  new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });

async function collect(stream: AsyncIterable<Uint8Array>): Promise<Uint8Array[]> {
  const out: Uint8Array[] = [];
  for await (const chunk of stream) out.push(chunk);
  return out;
}

describe('ToolsElevenLabsTextToSpeechService', () => {
  const originalApiKey = process.env[API_KEY_ENV];
  let values: Record<string, unknown>;
  const keyValueConfig = {
    getKeyValue: vi.fn((key: string) => Promise.resolve(values[key])),
  };
  const service = () => new ToolsElevenLabsTextToSpeechService(keyValueConfig as never);
  const synthesize = (text = 'hello', lang = 'en') => service().synthesize({ text, lang });

  beforeEach(() => {
    process.env[API_KEY_ENV] = FICTITIOUS_API_KEY;
    values = { [VOICE_KEY]: FICTITIOUS_VOICE };
    keyValueConfig.getKeyValue.mockReset();
    keyValueConfig.getKeyValue.mockImplementation((key: string) => Promise.resolve(values[key]));
    sdk.client.mockReset();
    sdk.stream.mockReset();
    sdk.client.mockImplementation(function () {
      return { textToSpeech: { stream: sdk.stream } };
    });
    sdk.stream.mockImplementation(() => Promise.resolve(streamOf([Uint8Array.from([1, 2])])));
  });

  afterEach(() => {
    if (originalApiKey === undefined) delete process.env[API_KEY_ENV];
    else process.env[API_KEY_ENV] = originalApiKey;
  });

  describeTextToSpeechContract((scenario) => {
    if (scenario.kind === 'missing-configuration') {
      process.env[API_KEY_ENV] = '';
    } else if (scenario.kind === 'provider-failure') {
      sdk.stream.mockRejectedValue(new Error(scenario.providerText));
    } else {
      sdk.stream.mockImplementation(() => Promise.resolve(streamOf(scenario.chunks)));
    }
    return service();
  });

  it('requests the fixed model, pcm_24000 and the voice from key-value', async () => {
    await collect(synthesize('Press New.', 'es-ES'));

    expect(sdk.stream).toHaveBeenCalledWith(FICTITIOUS_VOICE, {
      text: 'Press New.',
      modelId: 'eleven_flash_v2_5',
      outputFormat: 'pcm_24000',
      languageCode: 'es',
    });
  });

  it('makes no provider call for an empty text', async () => {
    expect(await collect(synthesize('   '))).toEqual([]);

    expect(sdk.client).not.toHaveBeenCalled();
    expect(sdk.stream).not.toHaveBeenCalled();
  });

  it('reads the voice on every call', async () => {
    await collect(synthesize());
    values[VOICE_KEY] = 'voice-changed';
    await collect(synthesize());

    expect(sdk.stream.mock.calls.map((args: unknown[]) => args[0])).toEqual([
      FICTITIOUS_VOICE,
      'voice-changed',
    ]);
  });

  it('reads the key on every call', async () => {
    process.env[API_KEY_ENV] = 'key-one';
    await collect(synthesize());
    process.env[API_KEY_ENV] = 'key-two';
    await collect(synthesize());

    expect(sdk.client.mock.calls.map((args: unknown[]) => args[0])).toEqual([
      { apiKey: 'key-one' },
      { apiKey: 'key-two' },
    ]);
  });

  it.each([undefined, '  '])(
    'names ELEVENLABS_API_KEY and calls no provider when the key is %j',
    async (value) => {
      if (value === undefined) delete process.env[API_KEY_ENV];
      else process.env[API_KEY_ENV] = value;

      await expect(collect(synthesize())).rejects.toThrowError(API_KEY_ENV);
      expect(sdk.client).not.toHaveBeenCalled();
      expect(sdk.stream).not.toHaveBeenCalled();
    },
  );

  it.each([undefined, '', '  ', 42])(
    'names tools.assistant.voiceId and calls no provider when the voice is %j',
    async (value) => {
      values[VOICE_KEY] = value;

      const error = await collect(synthesize()).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
      expect((error as Error).message).toContain(VOICE_KEY);
      expect(sdk.stream).not.toHaveBeenCalled();
    },
  );

  it('fails as a voice error when the stream breaks midway, keeping the chunks already yielded', async () => {
    let step = 0;
    sdk.stream.mockImplementation(() =>
      Promise.resolve(
        new ReadableStream({
          pull(controller) {
            step += 1;
            if (step === 1) controller.enqueue(Uint8Array.from([1, 2]));
            else controller.error(new Error('connection reset sk-leak'));
          },
        }),
      ),
    );
    const received: Uint8Array[] = [];

    const error = await (async () => {
      try {
        for await (const chunk of synthesize()) received.push(chunk);
      } catch (caught) {
        return caught;
      }
      return undefined;
    })();

    expect(received).toHaveLength(1);
    expect(error).toBeInstanceOf(ToolsAssistantVoiceError);
    expect((error as Error).message).not.toContain('sk-leak');
  });

  it('treats a chunk that is not bytes as a voice error instead of yielding it', async () => {
    sdk.stream.mockImplementation(() => Promise.resolve(streamOf(['not bytes'])));

    await expect(collect(synthesize())).rejects.toBeInstanceOf(ToolsAssistantVoiceError);
  });
});
