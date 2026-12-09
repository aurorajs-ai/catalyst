/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-action-type.module.yaml
 */
import {
  AutomationCreateRulesEngineActionTypeInput,
  AutomationUpdateRulesEngineActionTypeByIdInput,
  AutomationUpdateRulesEngineActionTypesInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for AutomationRulesEngineActionType — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type AutomationCreateRulesEngineActionTypePayload =
  AutomationCreateRulesEngineActionTypeInput & {
    parameters?: any;
  };

export type AutomationUpdateRulesEngineActionTypeByIdPayload =
  AutomationUpdateRulesEngineActionTypeByIdInput & {
    parameters?: any;
  };

export type AutomationUpdateRulesEngineActionTypesPayload =
  AutomationUpdateRulesEngineActionTypesInput & {
    parameters?: any;
  };
