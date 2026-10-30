import type { AutomationRulesEngineActionParameterDeclaration } from './automation-rules-engine-declaration.dto.js';

/** Code of the built-in action the engine provides; a consumer cannot declare an action with it. */
export const AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_CODE = 'MOVE_TO_STATE';

/**
 * The one parameter of `MOVE_TO_STATE`. Its options are the states of the entity's state machine,
 * resolved by the engine itself, so the declaration carries no resolver.
 */
export const AUTOMATION_RULES_ENGINE_MOVE_TO_STATE_PARAMETERS: AutomationRulesEngineActionParameterDeclaration[] =
  [{ code: 'stateCode', label: 'State', type: 'OPTIONS', required: true }];
