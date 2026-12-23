import { ToolsAssistantAgentModelService } from '@app/tools/agents/infrastructure/index.js';
import { TOOLS_ASSISTANT_MODEL } from '@app/tools/assistant-usage/domain/index.js';
import {
  TOOLS_ASSISTANT_STT,
  TOOLS_ASSISTANT_TTS,
} from '@app/tools/assistant-voice/domain/index.js';
import {
  ToolsElevenLabsSpeechToTextService,
  ToolsElevenLabsTextToSpeechService,
} from '@app/tools/elevenlabs/index.js';
import { Provider } from '@nestjs/common';

// Composition point: the ONLY file that names the adapters of the assistant ports (model, speech to
// text, text to speech). Each port is bound on its own, as a project decision made here in code (no
// env read, no ternary); `ToolsModule` only spreads the array. Swapping one speech provider is a
// change of its import and `useClass`, nothing else. The model port runs the `tools/assistant`
// agent, whose active version chooses the provider among those of `@config/tools-agent/`.
export const toolsAssistantProviderBindings: Provider[] = [
  { provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsAssistantAgentModelService },
  { provide: TOOLS_ASSISTANT_STT, useClass: ToolsElevenLabsSpeechToTextService },
  { provide: TOOLS_ASSISTANT_TTS, useClass: ToolsElevenLabsTextToSpeechService },
];
