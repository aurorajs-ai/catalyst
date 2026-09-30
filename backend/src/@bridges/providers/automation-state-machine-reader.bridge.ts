import { AutomationStateMachineReaderAdapter } from '@bridges/automation/state-machine/adapters/index.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/ports/index.js';
import { Provider } from '@nestjs/common';

export const automationStateMachineReaderBridge: Provider = {
  provide: AUTOMATION_STATE_MACHINE_READER,
  useExisting: AutomationStateMachineReaderAdapter,
};
