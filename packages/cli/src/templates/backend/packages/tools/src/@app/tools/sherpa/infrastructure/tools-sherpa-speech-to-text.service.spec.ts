import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { describeSpeechToTextContract } from '@app/tools/assistant-voice/domain/testing/index.js';
import { join } from 'node:path';
import { ToolsSherpaSpeechToTextService } from './tools-sherpa-speech-to-text.service.js';

// The native binding is replaced at its boundary: no model file and no addon are needed.
const native = vi.hoisted(() => ({ createAsync: vi.fn(), decodeAsync: vi.fn() }));

vi.mock('sherpa-onnx-node', () => ({
  default: { OfflineRecognizer: { createAsync: native.createAsync } },
}));

const MODEL_DIR_ENV = 'TOOLS_ASSISTANT_LOCAL_STT_MODEL_DIR';
const MODEL_DIR = '/fictitious/whisper';

interface FakeStream {
  acceptWaveform: ReturnType<typeof vi.fn>;
  setOption: ReturnType<typeof vi.fn>;
}

const pcm16 = (...samples: number[]): Uint8Array => {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  samples.forEach((sample, index) => view.setInt16(index * 2, sample, true));
  return bytes;
};

describe('ToolsSherpaSpeechToTextService', () => {
  const originalDir = process.env[MODEL_DIR_ENV];
  let streams: FakeStream[];
  const recognizer = {
    createStream: vi.fn(() => {
      const stream: FakeStream = { acceptWaveform: vi.fn(), setOption: vi.fn() };
      streams.push(stream);
      return stream;
    }),
    decodeAsync: native.decodeAsync,
  };
  const transcribe = (audio = pcm16(100, -100), lang = 'es') =>
    new ToolsSherpaSpeechToTextService().transcribe({ audio, lang });

  beforeEach(() => {
    process.env[MODEL_DIR_ENV] = MODEL_DIR;
    streams = [];
    recognizer.createStream.mockClear();
    native.createAsync.mockReset();
    native.createAsync.mockResolvedValue(recognizer);
    native.decodeAsync.mockReset();
    native.decodeAsync.mockResolvedValue({ text: 'hola' });
  });

  afterEach(() => {
    if (originalDir === undefined) delete process.env[MODEL_DIR_ENV];
    else process.env[MODEL_DIR_ENV] = originalDir;
  });

  describeSpeechToTextContract((scenario) => {
    if (scenario.kind === 'missing-configuration') {
      delete process.env[MODEL_DIR_ENV];
    } else if (scenario.kind === 'provider-failure') {
      native.decodeAsync.mockRejectedValue(new Error(scenario.providerText));
    } else {
      native.decodeAsync.mockResolvedValue({ text: scenario.text });
    }
    return new ToolsSherpaSpeechToTextService();
  });

  it('names the model directory variable when it has no value', async () => {
    delete process.env[MODEL_DIR_ENV];

    await expect(transcribe()).rejects.toThrow(MODEL_DIR_ENV);
    expect(native.createAsync).not.toHaveBeenCalled();
  });

  it('loads nothing for an empty phrase', async () => {
    await expect(transcribe(new Uint8Array(0))).resolves.toEqual({ text: '' });

    expect(native.createAsync).not.toHaveBeenCalled();
  });

  it('creates the recognizer lazily, with the offline Whisper files of the directory', async () => {
    const service = new ToolsSherpaSpeechToTextService();
    expect(native.createAsync).not.toHaveBeenCalled();

    await service.transcribe({ audio: pcm16(1), lang: 'es' });

    expect(native.createAsync).toHaveBeenCalledTimes(1);
    expect(native.createAsync.mock.calls[0][0].modelConfig).toMatchObject({
      whisper: {
        encoder: join(MODEL_DIR, 'turbo-encoder.int8.onnx'),
        decoder: join(MODEL_DIR, 'turbo-decoder.int8.onnx'),
        task: 'transcribe',
      },
      tokens: join(MODEL_DIR, 'turbo-tokens.txt'),
    });
  });

  it('reuses the recognizer of the first phrase', async () => {
    const service = new ToolsSherpaSpeechToTextService();

    await service.transcribe({ audio: pcm16(1), lang: 'es' });
    await service.transcribe({ audio: pcm16(2), lang: 'es' });

    expect(native.createAsync).toHaveBeenCalledTimes(1);
    expect(recognizer.createStream).toHaveBeenCalledTimes(2);
  });

  it('shares one load between two phrases that arrive before it ends', async () => {
    const service = new ToolsSherpaSpeechToTextService();

    await Promise.all([
      service.transcribe({ audio: pcm16(1), lang: 'es' }),
      service.transcribe({ audio: pcm16(2), lang: 'es' }),
    ]);

    expect(native.createAsync).toHaveBeenCalledTimes(1);
  });

  it('raises the per-stream token cap on every stream', async () => {
    const service = new ToolsSherpaSpeechToTextService();

    await service.transcribe({ audio: pcm16(1), lang: 'es' });
    await service.transcribe({ audio: pcm16(2), lang: 'es' });

    expect(streams).toHaveLength(2);
    for (const stream of streams) {
      expect(stream.setOption).toHaveBeenCalledWith('max_tokens_per_second', '15');
    }
  });

  it('sets the language of the phrase on its stream', async () => {
    await transcribe(pcm16(1), 'en-GB');

    expect(streams[0].setOption).toHaveBeenCalledWith('language', 'en');
  });

  it('feeds the phrase as 16 kHz floats and returns the trimmed transcript', async () => {
    native.decodeAsync.mockResolvedValue({ text: '  ¿Qué hora es?  ' });

    const result = await transcribe(pcm16(16384, -16384));

    expect(result).toEqual({ text: '¿Qué hora es?' });
    const waveform = streams[0].acceptWaveform.mock.calls[0][0];
    expect(waveform.sampleRate).toBe(16_000);
    expect(Array.from(waveform.samples)).toEqual([0.5, -0.5]);
  });

  it('decodes the stream it filled', async () => {
    await transcribe();

    expect(native.decodeAsync).toHaveBeenCalledWith(streams[0]);
  });

  it('keeps no failed load: the next phrase tries again', async () => {
    native.createAsync.mockRejectedValueOnce(new Error('cannot open /secret/path/model.onnx'));
    const service = new ToolsSherpaSpeechToTextService();

    const failure = await service.transcribe({ audio: pcm16(1), lang: 'es' }).catch((e) => e);
    expect(failure).toBeInstanceOf(ToolsAssistantVoiceError);
    expect(failure.message).toContain(MODEL_DIR_ENV);
    expect(failure.message).not.toContain('/secret/path');

    await expect(service.transcribe({ audio: pcm16(1), lang: 'es' })).resolves.toEqual({
      text: 'hola',
    });
    expect(native.createAsync).toHaveBeenCalledTimes(2);
  });
});
