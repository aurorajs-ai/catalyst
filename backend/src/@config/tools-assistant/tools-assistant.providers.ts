import { ToolsAnthropicAssistantModelService } from '@app/tools/anthropic/index.js';
import { TOOLS_ASSISTANT_MODEL } from '@app/tools/assistant-usage/domain/index.js';
import { Provider } from '@nestjs/common';

// Composition point: the ONLY file that names the adapter of the assistant model port. The choice is
// a project decision made here in code (no env read, no ternary); `ToolsModule` only spreads the
// array. Swapping the provider is a change of this import and `useClass`, nothing else.
export const toolsAssistantProviderBindings: Provider[] = [
  { provide: TOOLS_ASSISTANT_MODEL, useClass: ToolsAnthropicAssistantModelService },
];
