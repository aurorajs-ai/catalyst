import { AutomationStateMachineTransitionerAdapter } from '@bridges/automation/state-machine/adapters/index.js';
import { AUTOMATION_STATE_MACHINE_TRANSITIONER } from '@bridges/automation/state-machine/ports/index.js';
import { Provider } from '@nestjs/common';

export const automationStateMachineTransitionerBridge: Provider = {
  provide: AUTOMATION_STATE_MACHINE_TRANSITIONER,
  useExisting: AutomationStateMachineTransitionerAdapter,
};
