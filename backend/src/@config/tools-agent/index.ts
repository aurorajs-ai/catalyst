/**
 * Composition point of the agent providers (HR-PORTS-001). Every adapter listed here is available
 * at the same time and a version chooses one by its name.
 */
import { TOOLS_AGENT_PROVIDERS, type ToolsAgentProvider } from '@app/tools/agent/domain/index.js';
import { ToolsAnthropicAgentProviderService } from '@app/tools/anthropic/index.js';
import { ToolsOpenAiCompatibleAgentProviderService } from '@app/tools/openai-compatible/index.js';
import type { Provider } from '@nestjs/common';

const adapters = [ToolsAnthropicAgentProviderService, ToolsOpenAiCompatibleAgentProviderService];

export const toolsAgentProviderBindings: Provider[] = [
  ...adapters,
  {
    provide: TOOLS_AGENT_PROVIDERS,
    useFactory: (...providers: ToolsAgentProvider[]) => providers,
    inject: adapters,
  },
];
