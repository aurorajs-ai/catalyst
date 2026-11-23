import {
  ToolsAssistantVoiceError,
  type ToolsAssistantSpeechInput,
  type ToolsAssistantSpeechToText,
} from '@app/tools/assistant-voice/domain/index.js';
import { Injectable } from '@nestjs/common';
import { join } from 'node:path';
import sherpa from 'sherpa-onnx-node';
import {
  toolsSherpaLanguageCode,
  toolsSherpaPcm16ToFloat32,
  toolsSherpaReadModelDir,
  type ToolsSherpaNativeBinding,
  type ToolsSherpaOfflineRecognizer,
} from '../shared/index.js';

const MODEL_DIR_ENV = 'TOOLS_ASSISTANT_LOCAL_STT_MODEL_DIR';
const SAMPLE_RATE = 16_000;
// sherpa 2.x cuts the transcript at 6 tokens per second by default, which truncates ordinary speech.
const MAX_TOKENS_PER_SECOND = '15';

const binding: ToolsSherpaNativeBinding = sherpa;

@Injectable()
export class ToolsSherpaSpeechToTextService implements ToolsAssistantSpeechToText {
  // Created on first use and shared: loading takes seconds and about 1.5 GB of memory.
  private recognizer: Promise<ToolsSherpaOfflineRecognizer> | undefined;

  async transcribe(input: ToolsAssistantSpeechInput): Promise<{ text: string }> {
    // Nothing to recognize: do not load the engine for it, and Whisper would invent words from silence.
    if (input.audio.byteLength === 0) {
      return { text: '' };
    }
    const recognizer = await this.engine();

    try {
      const stream = recognizer.createStream();
      stream.acceptWaveform({
        sampleRate: SAMPLE_RATE,
        samples: toolsSherpaPcm16ToFloat32(input.audio),
      });
      stream.setOption('max_tokens_per_second', MAX_TOKENS_PER_SECOND);
      stream.setOption('language', toolsSherpaLanguageCode(input.lang));

      const result = await recognizer.decodeAsync(stream);
      return { text: result.text.trim() };
    } catch {
      // The native message is not kept: it can carry file paths.
      throw new ToolsAssistantVoiceError('The sherpa speech-to-text decoding failed.');
    }
  }

  private engine(): Promise<ToolsSherpaOfflineRecognizer> {
    const directory = toolsSherpaReadModelDir(MODEL_DIR_ENV);

    this.recognizer ??= binding.OfflineRecognizer.createAsync({
      featConfig: { sampleRate: SAMPLE_RATE, featureDim: 80 },
      modelConfig: {
        whisper: {
          encoder: join(directory, 'turbo-encoder.int8.onnx'),
          decoder: join(directory, 'turbo-decoder.int8.onnx'),
          task: 'transcribe',
        },
        tokens: join(directory, 'turbo-tokens.txt'),
        numThreads: 4,
        provider: 'cpu',
      },
    }).catch(() => {
      // A failed load is not kept, so fixing the files applies to the next phrase.
      this.recognizer = undefined;
      throw new ToolsAssistantVoiceError(
        `The sherpa speech-to-text model failed to load; check the files in ${MODEL_DIR_ENV}.`,
      );
    });

    return this.recognizer;
  }
}
