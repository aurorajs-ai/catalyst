import {
  ToolsAssistantVoiceError,
  type ToolsAssistantSpeechInput,
  type ToolsAssistantSpeechToText,
} from '@app/tools/assistant-voice/domain/index.js';
import {
  AudioFormat,
  CommitStrategy,
  ElevenLabsClient,
  RealtimeEvents,
  type RealtimeConnection,
} from '@elevenlabs/elevenlabs-js';
import { Injectable } from '@nestjs/common';
import {
  toolsElevenLabsIsCommittedTranscript,
  toolsElevenLabsLanguageCode,
  toolsElevenLabsReadApiKey,
} from '../shared/index.js';

// Fixed here: F1 supports one value, so a key-value would be configuration nobody needs yet.
const MODEL_ID = 'scribe_v2_realtime';
const SAMPLE_RATE = 16_000;
// One second of PCM16 mono: bounds each socket message, since the provider limits chunk size.
const SEND_CHUNK_BYTES = SAMPLE_RATE * 2;

@Injectable()
export class ToolsElevenLabsSpeechToTextService implements ToolsAssistantSpeechToText {
  async transcribe(input: ToolsAssistantSpeechInput): Promise<{ text: string }> {
    const apiKey = toolsElevenLabsReadApiKey();

    if (input.audio.byteLength === 0) {
      return { text: '' };
    }

    let connection: RealtimeConnection | undefined;
    try {
      connection = await new ElevenLabsClient({ apiKey }).speechToText.realtime.connect({
        modelId: MODEL_ID,
        audioFormat: AudioFormat.PCM_16000,
        sampleRate: SAMPLE_RATE,
        commitStrategy: CommitStrategy.MANUAL,
        languageCode: toolsElevenLabsLanguageCode(input.lang),
      });

      return { text: await this.committedTranscript(connection, input.audio) };
    } catch {
      // Neither the SDK message nor its cause is kept: a failed request may echo the key or the audio text.
      throw new ToolsAssistantVoiceError('The ElevenLabs speech-to-text request failed.');
    } finally {
      connection?.close();
    }
  }

  /** `connect` resolves before the socket is ready, so the phrase goes out on `session_started`. */
  private committedTranscript(connection: RealtimeConnection, audio: Uint8Array): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const fail = (): void => reject(new Error('speech-to-text failed'));

      connection.on(RealtimeEvents.SESSION_STARTED, () => {
        try {
          for (let offset = 0; offset < audio.byteLength; offset += SEND_CHUNK_BYTES) {
            const slice = audio.subarray(offset, offset + SEND_CHUNK_BYTES);
            connection.send({ audioBase64: Buffer.from(slice).toString('base64') });
          }
          connection.commit();
        } catch {
          fail();
        }
      });
      connection.on(RealtimeEvents.COMMITTED_TRANSCRIPT, (event: unknown) => {
        if (toolsElevenLabsIsCommittedTranscript(event)) {
          resolve(event.text);
        }
      });
      connection.on(RealtimeEvents.ERROR, fail);
      connection.on(RealtimeEvents.CLOSE, fail);
    });
  }
}
