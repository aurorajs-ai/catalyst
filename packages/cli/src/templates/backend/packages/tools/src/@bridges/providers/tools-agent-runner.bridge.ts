import { ToolsAgentRunnerAdapter } from '@bridges/tools/agent/adapters/index.js';
import { TOOLS_AGENT_RUNNER } from '@bridges/tools/agent/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsAgentRunnerBridge: Provider = {
  provide: TOOLS_AGENT_RUNNER,
  useExisting: ToolsAgentRunnerAdapter,
};
