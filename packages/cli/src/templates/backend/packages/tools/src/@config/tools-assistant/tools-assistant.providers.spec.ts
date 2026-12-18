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
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import { ToolsOpenAiCompatibleAssistantModelService } from '@app/tools/openai-compatible/index.js';
import {
  ToolsSherpaSpeechToTextService,
  ToolsSherpaTextToSpeechService,
} from '@app/tools/sherpa/index.js';
import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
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

// The local profile is this same file with other classes in `useClass`: nothing else changes. A
// private copy of the array resolves through the container to show the three ports accept them.
describe('local profile bindings', () => {
  const localBindings: Provider[] = [
    { provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsOpenAiCompatibleAssistantModelService },
    { provide: TOOLS_ASSISTANT_STT, useClass: ToolsSherpaSpeechToTextService },
    { provide: TOOLS_ASSISTANT_TTS, useClass: ToolsSherpaTextToSpeechService },
  ];

  it('resolves the three ports to the local adapters', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        { provide: ToolsKeyValueConfigService, useValue: { getKeyValue: vi.fn() } },
        { provide: AUDITING_HTTP_MONITOR, useValue: { createFetch: () => globalThis.fetch } },
        ...localBindings,
      ],
    }).compile();

    expect(moduleRef.get(TOOLS_ASSISTANT_MODEL)).toBeInstanceOf(
      ToolsOpenAiCompatibleAssistantModelService,
    );
    expect(moduleRef.get(TOOLS_ASSISTANT_STT)).toBeInstanceOf(ToolsSherpaSpeechToTextService);
    expect(moduleRef.get(TOOLS_ASSISTANT_TTS)).toBeInstanceOf(ToolsSherpaTextToSpeechService);
  });

  it('differs from the default bindings only in the classes', () => {
    expect(localBindings.map((binding) => (binding as { provide: unknown }).provide)).toEqual(
      toolsAssistantProviderBindings.map((binding) => (binding as { provide: unknown }).provide),
    );
  });
});
