import { AutomationRulesEngineEvaluatorAdapter } from '@bridges/automation/rules-engine/adapters/index.js';
import { AUTOMATION_RULES_ENGINE_EVALUATOR } from '@bridges/automation/rules-engine/ports/index.js';
import { Provider } from '@nestjs/common';

export const automationRulesEngineEvaluatorBridge: Provider = {
  provide: AUTOMATION_RULES_ENGINE_EVALUATOR,
  useExisting: AutomationRulesEngineEvaluatorAdapter,
};
