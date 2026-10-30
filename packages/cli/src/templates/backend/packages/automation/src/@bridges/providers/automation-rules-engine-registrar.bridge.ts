import { AutomationRulesEngineRegistrarAdapter } from '@bridges/automation/rules-engine/adapters/index.js';
import { AUTOMATION_RULES_ENGINE_REGISTRAR } from '@bridges/automation/rules-engine/ports/index.js';
import { Provider } from '@nestjs/common';

export const automationRulesEngineRegistrarBridge: Provider = {
  provide: AUTOMATION_RULES_ENGINE_REGISTRAR,
  useExisting: AutomationRulesEngineRegistrarAdapter,
};
