import { ToolsAnthropicAssistantModelService } from '@app/tools/anthropic/index.js';
import { TOOLS_ASSISTANT_MODEL } from '@app/tools/assistant-usage/domain/index.js';
import { toolsAssistantProviderBindings } from './tools-assistant.providers.js';

describe('toolsAssistantProviderBindings', () => {
  it('binds the model port to the Anthropic adapter', () => {
    expect(toolsAssistantProviderBindings).toEqual([
      { provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsAnthropicAssistantModelService },
    ]);
  });
});
