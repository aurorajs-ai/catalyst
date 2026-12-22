import { ToolsAgentRegistrarAdapter } from '@bridges/tools/agent/adapters/index.js';
import { TOOLS_AGENT_REGISTRAR } from '@bridges/tools/agent/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsAgentRegistrarBridge: Provider = {
  provide: TOOLS_AGENT_REGISTRAR,
  useExisting: ToolsAgentRegistrarAdapter,
};
