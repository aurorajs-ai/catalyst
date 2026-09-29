import { ToolsStateMachineTransitionerAdapter } from '@bridges/tools/state-machine/adapters/index.js';
import { TOOLS_STATE_MACHINE_TRANSITIONER } from '@bridges/tools/state-machine/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsStateMachineTransitionerBridge: Provider = {
  provide: TOOLS_STATE_MACHINE_TRANSITIONER,
  useExisting: ToolsStateMachineTransitionerAdapter,
};
