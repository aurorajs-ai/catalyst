import {
  ToolsAssistantVoiceError,
  type ToolsAssistantTextToSpeech,
} from '@app/tools/assistant-voice/domain/index.js';
import { Injectable } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sherpa from 'sherpa-onnx-node';
import {
  toolsSherpaFloat32ToPcm16,
  toolsSherpaNormalizeSpanishText,
  toolsSherpaParseTokenSet,
  toolsSherpaReadModelDir,
  type ToolsSherpaNativeBinding,
  type ToolsSherpaOfflineTts,
} from '../shared/index.js';

const MODEL_DIR_ENV = 'TOOLS_ASSISTANT_LOCAL_TTS_MODEL_DIR';
// The port's output rate; the voice's native rate (22 050 Hz) is converted here, not by the client.
const OUTPUT_RATE = 24_000;

const binding: ToolsSherpaNativeBinding = sherpa;

interface Engine {
  tts: ToolsSherpaOfflineTts;
  tokens: ReadonlySet<string>;
}

const failed = (): ToolsAssistantVoiceError =>
  // The native message is not kept: it can carry file paths.
  new ToolsAssistantVoiceError('The sherpa text-to-speech synthesis failed.');

/** One Spanish voice (`vits-coqui-es-css10`): `lang` does not select anything. */
@Injectable()
export class ToolsSherpaTextToSpeechService implements ToolsAssistantTextToSpeech {
  // Created on first use and shared: loading takes memory and time.
  private engine: Promise<Engine> | undefined;

  async *synthesize(input: { text: string; lang: string }): AsyncGenerator<Uint8Array> {
    if (input.text.trim() === '') {
      return;
    }
    const { tts, tokens } = await this.loadEngine();
    const text = toolsSherpaNormalizeSpanishText(input.text, tokens);
    if (text === '') {
      return;
    }

    // `onProgress` fires once per sentence while `generateAsync` is still running: the chunks are
    // queued and handed to the consumer as they arrive.
    const resampler = new binding.LinearResampler(tts.sampleRate, OUTPUT_RATE);
    const queue: Uint8Array[] = [];
    let wake: (() => void) | undefined;
    let finished = false;
    let failure: unknown;
    let cancelled = false;

    const generation = tts
      .generateAsync({
        text,
        sid: 0,
        speed: 1,
        onProgress: ({ samples }) => {
          queue.push(toolsSherpaFloat32ToPcm16(resampler.resample(samples)));
          wake?.();
          return cancelled ? 0 : 1;
        },
      })
      .catch((error: unknown) => {
        failure = error;
      })
      .finally(() => {
        finished = true;
        wake?.();
      });

    try {
      for (;;) {
        for (let chunk = queue.shift(); chunk; chunk = queue.shift()) {
          yield chunk;
        }
        if (finished) {
          break;
        }
        await new Promise<void>((resolve) => (wake = resolve));
      }
    } finally {
      cancelled = true;
    }
    await generation;
    if (failure !== undefined) {
      throw failed();
    }
  }

  private loadEngine(): Promise<Engine> {
    const directory = toolsSherpaReadModelDir(MODEL_DIR_ENV);
    const tokensFile = join(directory, 'tokens.txt');

    this.engine ??= Promise.all([
      binding.OfflineTts.createAsync({
        model: {
          vits: { model: join(directory, 'model.onnx'), tokens: tokensFile, dataDir: '' },
          numThreads: 4,
          provider: 'cpu',
        },
      }),
      readFile(tokensFile, 'utf8'),
    ]).then(
      ([tts, tokensContent]) => ({ tts, tokens: toolsSherpaParseTokenSet(tokensContent) }),
      () => {
        // A failed load is not kept, so fixing the files applies to the next text.
        this.engine = undefined;
        throw new ToolsAssistantVoiceError(
          `The sherpa text-to-speech model failed to load; check the files in ${MODEL_DIR_ENV}.`,
        );
      },
    );

    return this.engine;
  }
}
