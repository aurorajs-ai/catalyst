import {
  ToolsAssistantVoiceError,
  type ToolsAssistantTextToSpeech,
} from '@app/tools/assistant-voice/domain/index.js';
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ElevenLabsClient } from '@elevenlabs/elevenlabs-js';
import { Injectable } from '@nestjs/common';
import {
  toolsElevenLabsEvenChunks,
  toolsElevenLabsLanguageCode,
  toolsElevenLabsReadApiKey,
} from '../shared/index.js';

const KEY_VOICE_ID = 'tools.assistant.voiceId';
// Fixed here: F1 supports one value, so a key-value would be configuration nobody needs yet.
// v4 Turbo spells out amounts, dates and tax ids on its own; Flash v2.5 skips that normalization by
// default and stumbles over them. v4 Turbo ignores a speed setting: pacing comes from the voice.
const MODEL_ID = 'eleven_v4_turbo';
const OUTPUT_FORMAT = 'pcm_24000';

const requestFailed = (): ToolsAssistantVoiceError =>
  // Neither the SDK message nor its cause is kept: a failed request may echo the key or the text.
  new ToolsAssistantVoiceError('The ElevenLabs text-to-speech request failed.');

@Injectable()
export class ToolsElevenLabsTextToSpeechService implements ToolsAssistantTextToSpeech {
  constructor(private readonly keyValueConfig: ToolsKeyValueConfigService) {}

  async *synthesize(input: { text: string; lang: string }): AsyncGenerator<Uint8Array> {
    // Nothing to speak: the provider would reject or bill an empty request.
    if (input.text.trim() === '') {
      return;
    }
    // Both read on every call, so a rotated key or a changed voice applies to the next phrase.
    const apiKey = toolsElevenLabsReadApiKey();
    const voiceId = await this.readVoiceId();

    let stream: ReadableStream<unknown>;
    try {
      stream = await new ElevenLabsClient({ apiKey }).textToSpeech.stream(voiceId, {
        text: input.text,
        modelId: MODEL_ID,
        outputFormat: OUTPUT_FORMAT,
        languageCode: toolsElevenLabsLanguageCode(input.lang),
      });
    } catch {
      throw requestFailed();
    }

    yield* toolsElevenLabsEvenChunks(this.readBytes(stream));
  }

  private async *readBytes(stream: ReadableStream<unknown>): AsyncGenerator<Uint8Array> {
    const reader = stream.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) {
          return;
        }
        if (!(value instanceof Uint8Array)) {
          throw requestFailed();
        }
        yield value;
      }
    } catch {
      throw requestFailed();
    } finally {
      await reader.cancel().catch(() => undefined);
    }
  }

  private async readVoiceId(): Promise<string> {
    const value = await this.keyValueConfig.getKeyValue(KEY_VOICE_ID);

    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new ToolsAssistantVoiceError(
        `Key-value "${KEY_VOICE_ID}" has no value; set it in the key-value configuration.`,
      );
    }

    return value;
  }
}
