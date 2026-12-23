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
import { ToolsKeyValueConfigService } from '@app/tools/key-value/shared/services/index.js';
import {
  ToolsSherpaSpeechToTextService,
  ToolsSherpaTextToSpeechService,
} from '@app/tools/sherpa/index.js';
import { AUDITING_HTTP_MONITOR } from '@bridges/auditing/http-communication/index.js';
import { Provider } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { toolsAssistantProviderBindings } from './tools-assistant.providers.js';

describe('toolsAssistantProviderBindings', () => {
  it('binds the model port to the assistant agent and both speech ports to ElevenLabs', () => {
    expect(toolsAssistantProviderBindings).toEqual([
      { provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsAssistantAgentModelService },
      { provide: TOOLS_ASSISTANT_STT, useClass: ToolsElevenLabsSpeechToTextService },
      { provide: TOOLS_ASSISTANT_TTS, useClass: ToolsElevenLabsTextToSpeechService },
    ]);
  });
});

// The local speech profile is this same file with other classes in `useClass`: nothing else changes.
// A private copy of the array resolves through the container to show the two ports accept them.
describe('local speech profile bindings', () => {
  const localBindings: Provider[] = [
    { provide: TOOLS_ASSISTANT_STT, useClass: ToolsSherpaSpeechToTextService },
    { provide: TOOLS_ASSISTANT_TTS, useClass: ToolsSherpaTextToSpeechService },
  ];

  it('resolves the two speech ports to the local adapters', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        { provide: ToolsKeyValueConfigService, useValue: { getKeyValue: vi.fn() } },
        { provide: AUDITING_HTTP_MONITOR, useValue: { createFetch: () => globalThis.fetch } },
        ...localBindings,
      ],
    }).compile();

    expect(moduleRef.get(TOOLS_ASSISTANT_STT)).toBeInstanceOf(ToolsSherpaSpeechToTextService);
    expect(moduleRef.get(TOOLS_ASSISTANT_TTS)).toBeInstanceOf(ToolsSherpaTextToSpeechService);
  });

  it('replaces only ports the default profile binds', () => {
    const provided = toolsAssistantProviderBindings.map(
      (binding) => (binding as { provide: unknown }).provide,
    );

    expect(provided).toEqual(
      expect.arrayContaining(
        localBindings.map((binding) => (binding as { provide: unknown }).provide),
      ),
    );
  });
});
