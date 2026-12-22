/**
 * Composition point of the agent providers (HR-PORTS-001). Every adapter listed here is available
 * at the same time and a version chooses one by its name.
 */
import { TOOLS_AGENT_PROVIDERS, type ToolsAgentProvider } from '@app/tools/agent/domain/index.js';
import type { Provider } from '@nestjs/common';

export const toolsAgentProviderBindings: Provider[] = [
  { provide: TOOLS_AGENT_PROVIDERS, useValue: [] satisfies ToolsAgentProvider[] },
];
