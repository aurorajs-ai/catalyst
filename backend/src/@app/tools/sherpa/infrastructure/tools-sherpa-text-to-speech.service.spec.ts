import { ToolsAssistantVoiceError } from '@app/tools/assistant-voice/domain/index.js';
import { describeTextToSpeechContract } from '@app/tools/assistant-voice/domain/testing/index.js';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ToolsSherpaTextToSpeechService } from './tools-sherpa-text-to-speech.service.js';

// The native binding is replaced at its boundary: no model file and no addon are needed.
const native = vi.hoisted(() => ({
  createAsync: vi.fn(),
  generateAsync: vi.fn(),
  resamplers: [] as { inputRate: number; outputRate: number }[],
}));

vi.mock('sherpa-onnx-node', () => ({
  default: {
    OfflineTts: { createAsync: native.createAsync },
    // Nearest-sample resampler: enough to prove the rates the adapter asks for and the length it yields.
    LinearResampler: class {
      constructor(
        private readonly inputRate: number,
        private readonly outputRate: number,
      ) {
        native.resamplers.push({ inputRate, outputRate });
      }
      resample(samples: Float32Array): Float32Array {
        const length = Math.round((samples.length * this.outputRate) / this.inputRate);
        return Float32Array.from(
          { length },
          (_, i) => samples[Math.floor((i * this.inputRate) / this.outputRate)],
        );
      }
    },
  },
}));

const MODEL_DIR_ENV = 'TOOLS_ASSISTANT_LOCAL_TTS_MODEL_DIR';
const LETTERS = 'abcdefghijklmnopqrstuvwxyzáéíóúüñ';

const int16Samples = (bytes: Uint8Array): Float32Array => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Float32Array.from(
    { length: bytes.byteLength / 2 },
    (_, i) => view.getInt16(i * 2, true) / 32768,
  );
};

async function collect(stream: AsyncIterable<Uint8Array>): Promise<Uint8Array[]> {
  const out: Uint8Array[] = [];
  for await (const chunk of stream) out.push(chunk);
  return out;
}

describe('ToolsSherpaTextToSpeechService', () => {
  const originalDir = process.env[MODEL_DIR_ENV];
  let modelDir: string;
  let sampleRate: number;
  const engine = {
    get sampleRate() {
      return sampleRate;
    },
    generateAsync: native.generateAsync,
  };
  const synthesize = (text = 'hola', lang = 'es') =>
    new ToolsSherpaTextToSpeechService().synthesize({ text, lang });

  beforeAll(() => {
    modelDir = mkdtempSync(join(tmpdir(), 'sherpa-tts-'));
    const tokens = [...LETTERS, ...LETTERS.toUpperCase(), ' ', ',', '.', '?'];
    writeFileSync(
      join(modelDir, 'tokens.txt'),
      `<PAD> 0\n${tokens.map((t, i) => `${t} ${i + 4}`).join('\n')}\n`,
    );
  });

  afterAll(() => {
    rmSync(modelDir, { recursive: true, force: true });
  });

  beforeEach(() => {
    process.env[MODEL_DIR_ENV] = modelDir;
    sampleRate = 24_000;
    native.resamplers.length = 0;
    native.createAsync.mockReset();
    native.createAsync.mockResolvedValue(engine);
    native.generateAsync.mockReset();
    native.generateAsync.mockImplementation(async ({ onProgress }) => {
      onProgress({ samples: new Float32Array(240), progress: 1 });
      return {};
    });
  });

  afterEach(() => {
    if (originalDir === undefined) delete process.env[MODEL_DIR_ENV];
    else process.env[MODEL_DIR_ENV] = originalDir;
  });

  describeTextToSpeechContract((scenario) => {
    if (scenario.kind === 'missing-configuration') {
      delete process.env[MODEL_DIR_ENV];
    } else if (scenario.kind === 'provider-failure') {
      native.generateAsync.mockRejectedValue(new Error(scenario.providerText));
    } else {
      const samples = int16Samples(Buffer.concat(scenario.chunks));
      native.generateAsync.mockImplementation(async ({ onProgress }) => {
        const half = Math.floor(samples.length / 2);
        onProgress({ samples: samples.slice(0, half), progress: 0.5 });
        onProgress({ samples: samples.slice(half), progress: 1 });
        return {};
      });
    }
    return new ToolsSherpaTextToSpeechService();
  });

  it('names the model directory variable when it has no value', async () => {
    delete process.env[MODEL_DIR_ENV];

    await expect(collect(synthesize())).rejects.toThrow(MODEL_DIR_ENV);
    expect(native.createAsync).not.toHaveBeenCalled();
  });

  it('loads nothing for an empty text', async () => {
    expect(await collect(synthesize(''))).toEqual([]);
    expect(await collect(synthesize('   '))).toEqual([]);

    expect(native.createAsync).not.toHaveBeenCalled();
  });

  it('creates the engine lazily with the VITS files of the directory and reuses it', async () => {
    const service = new ToolsSherpaTextToSpeechService();
    expect(native.createAsync).not.toHaveBeenCalled();

    await collect(service.synthesize({ text: 'hola', lang: 'es' }));
    await collect(service.synthesize({ text: 'adiós', lang: 'es' }));

    expect(native.createAsync).toHaveBeenCalledTimes(1);
    expect(native.createAsync.mock.calls[0][0].model.vits).toMatchObject({
      model: join(modelDir, 'model.onnx'),
      tokens: join(modelDir, 'tokens.txt'),
      dataDir: '',
    });
  });

  it('resamples the native rate to 24 kHz', async () => {
    sampleRate = 22_050;
    native.generateAsync.mockImplementation(async ({ onProgress }) => {
      onProgress({ samples: new Float32Array(22_050), progress: 1 });
      return {};
    });

    const chunks = await collect(synthesize());

    expect(native.resamplers).toEqual([{ inputRate: 22_050, outputRate: 24_000 }]);
    expect(chunks.reduce((total, chunk) => total + chunk.byteLength, 0)).toBe(24_000 * 2);
  });

  it('synthesizes the normalized text', async () => {
    await collect(synthesize('La cuenta 4300 recoge el 21 % de IVA.'));

    expect(native.generateAsync.mock.calls[0][0]).toMatchObject({
      text: 'La cuenta cuatro mil trescientos recoge el veintiuno por ciento de IVA.',
      sid: 0,
    });
  });

  it('yields no audio when nothing speakable is left after normalizing', async () => {
    expect(await collect(synthesize('***'))).toEqual([]);

    expect(native.generateAsync).not.toHaveBeenCalled();
  });

  it('yields each sentence as soon as the engine reports it', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let finished = false;
    native.generateAsync.mockImplementation(async ({ onProgress }) => {
      onProgress({ samples: new Float32Array(10), progress: 0.5 });
      await gate;
      onProgress({ samples: new Float32Array(20), progress: 1 });
      finished = true;
      return {};
    });

    const iterator = synthesize()[Symbol.asyncIterator]();
    const first = await iterator.next();

    expect(first.done).toBe(false);
    expect(first.value?.byteLength).toBe(20);
    expect(finished).toBe(false);

    release();
    const second = await iterator.next();
    expect(second.value?.byteLength).toBe(40);
    expect((await iterator.next()).done).toBe(true);
  });

  it('tells the engine to stop when the consumer stops listening', async () => {
    let onProgress: (info: { samples: Float32Array; progress: number }) => unknown = () => 1;
    native.generateAsync.mockImplementation(async (request) => {
      onProgress = request.onProgress;
      onProgress({ samples: new Float32Array(10), progress: 0.5 });
      return {};
    });

    const iterator = synthesize()[Symbol.asyncIterator]();
    await iterator.next();
    await iterator.return?.(undefined);

    expect(onProgress({ samples: new Float32Array(10), progress: 0.7 })).toBe(0);
  });

  it('keeps no failed load: the next text tries again, and no native text leaks', async () => {
    native.createAsync.mockRejectedValueOnce(new Error('cannot open /secret/path/model.onnx'));
    const service = new ToolsSherpaTextToSpeechService();

    const failure = await collect(service.synthesize({ text: 'hola', lang: 'es' })).catch((e) => e);
    expect(failure).toBeInstanceOf(ToolsAssistantVoiceError);
    expect(failure.message).toContain(MODEL_DIR_ENV);
    expect(failure.message).not.toContain('/secret/path');

    expect((await collect(service.synthesize({ text: 'hola', lang: 'es' }))).length).toBe(1);
    expect(native.createAsync).toHaveBeenCalledTimes(2);
  });
});
