import { ToolsStateMachineReaderAdapter } from '@bridges/tools/state-machine/adapters/index.js';
import { TOOLS_STATE_MACHINE_READER } from '@bridges/tools/state-machine/ports/index.js';
import { Provider } from '@nestjs/common';

export const toolsStateMachineReaderBridge: Provider = {
  provide: TOOLS_STATE_MACHINE_READER,
  useExisting: ToolsStateMachineReaderAdapter,
};
