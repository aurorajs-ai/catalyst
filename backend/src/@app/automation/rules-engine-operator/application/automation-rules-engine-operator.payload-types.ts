/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-operator.aurora.yaml
 */
import {
  AutomationCreateRulesEngineOperatorInput,
  AutomationUpdateRulesEngineOperatorByIdInput,
  AutomationUpdateRulesEngineOperatorsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for AutomationRulesEngineOperator — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type AutomationCreateRulesEngineOperatorPayload =
  AutomationCreateRulesEngineOperatorInput & {
    requiresValue?: boolean;
  };

export type AutomationUpdateRulesEngineOperatorByIdPayload =
  AutomationUpdateRulesEngineOperatorByIdInput & {
    requiresValue?: boolean;
  };

export type AutomationUpdateRulesEngineOperatorsPayload =
  AutomationUpdateRulesEngineOperatorsInput & {
    requiresValue?: boolean;
  };
