import { AutomationStateMachineRegistrarAdapter } from '@bridges/automation/state-machine/adapters/index.js';
import { AUTOMATION_STATE_MACHINE_REGISTRAR } from '@bridges/automation/state-machine/ports/index.js';
import { Provider } from '@nestjs/common';

export const automationStateMachineRegistrarBridge: Provider = {
  provide: AUTOMATION_STATE_MACHINE_REGISTRAR,
  useExisting: AutomationStateMachineRegistrarAdapter,
};
