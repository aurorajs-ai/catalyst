import { ToolsAnthropicAssistantModelService } from '@app/tools/anthropic/index.js';
import { TOOLS_ASSISTANT_MODEL } from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_STT,
  TOOLS_ASSISTANT_TTS,
} from '@app/tools/assistant-voice/domain/index.js';
import {
  ToolsElevenLabsSpeechToTextService,
  ToolsElevenLabsTextToSpeechService,
} from '@app/tools/elevenlabs/index.js';
import { toolsAssistantProviderBindings } from './tools-assistant.providers.js';

describe('toolsAssistantProviderBindings', () => {
  it('binds the model port to Anthropic and both speech ports to ElevenLabs', () => {
    expect(toolsAssistantProviderBindings).toEqual([
      { provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsAnthropicAssistantModelService },
      { provide: TOOLS_ASSISTANT_STT, useClass: ToolsElevenLabsSpeechToTextService },
      { provide: TOOLS_ASSISTANT_TTS, useClass: ToolsElevenLabsTextToSpeechService },
    ]);
  });
});
