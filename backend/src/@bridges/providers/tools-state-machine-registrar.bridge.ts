import { ToolsStateMachineRegistrarAdapter } from '@bridges/tools/state-machine/adapters/index.js';
import { TOOLS_STATE_MACHINE_REGISTRAR } from '@bridges/tools/state-machine/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsStateMachineRegistrarBridge: Provider = {
  provide: TOOLS_STATE_MACHINE_REGISTRAR,
  useExisting: ToolsStateMachineRegistrarAdapter,
};
