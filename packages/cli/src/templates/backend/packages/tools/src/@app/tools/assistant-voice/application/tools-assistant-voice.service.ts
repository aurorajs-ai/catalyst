import { ToolsDrizzleAssistantConversationRepository } from '@app/tools/assistant-conversation/infrastructure/drizzle/tools-drizzle-assistant-conversation.repository.js';
import { Inject, Injectable } from '@nestjs/common';
import {
  TOOLS_ASSISTANT_STT,
  TOOLS_ASSISTANT_TTS,
  ToolsAssistantVoiceError,
  ToolsAssistantVoiceTurnNotFoundError,
  type ToolsAssistantSpeechToText,
  type ToolsAssistantTextToSpeech,
} from '../domain/index.js';

@Injectable()
export class ToolsAssistantVoiceService {
  constructor(
    @Inject(TOOLS_ASSISTANT_STT) private readonly stt: ToolsAssistantSpeechToText,
    @Inject(TOOLS_ASSISTANT_TTS) private readonly tts: ToolsAssistantTextToSpeech,
    private readonly repository: ToolsDrizzleAssistantConversationRepository,
  ) {}

  /**
   * @rule BR-TOOLS-ASSISTANT-USAGE-008
   */
  async transcribe(audio: Uint8Array, lang: string): Promise<{ text: string }> {
    try {
      return await this.stt.transcribe({ audio, lang });
    } catch (error) {
      throw toVoiceError(error, 'speech to text failed');
    }
  }

  /**
   * Streams the speech of the `answer` of one stored turn, and of nothing else. The turn is read by
   * id AND account, so a turn of another account is indistinguishable from a missing one.
   *
   * @rule BR-TOOLS-ASSISTANT-CONVERSATION-001
   * @rule BR-TOOLS-ASSISTANT-USAGE-009
   */
  async speak(accountId: string, turnId: string, lang: string): Promise<AsyncIterable<Uint8Array>> {
    const [turn] = await this.repository.get({
      queryStatement: {
        where: { id: { eq: turnId }, accountId: { eq: accountId } },
        limit: 1,
      },
    });
    if (!turn) {
      throw new ToolsAssistantVoiceTurnNotFoundError();
    }

    return this.synthesize(turn.answer, lang);
  }

  private async *synthesize(text: string, lang: string): AsyncGenerator<Uint8Array> {
    try {
      yield* this.tts.synthesize({ text, lang });
    } catch (error) {
      throw toVoiceError(error, 'text to speech failed');
    }
  }
}

// A foreign error may carry provider text or keys: only the fixed message leaves.
function toVoiceError(error: unknown, message: string): ToolsAssistantVoiceError {
  return error instanceof ToolsAssistantVoiceError ? error : new ToolsAssistantVoiceError(message);
}
