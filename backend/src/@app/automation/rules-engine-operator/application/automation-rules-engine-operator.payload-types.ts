/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import {
  AutomationCreateRulesEngineOperatorInput,
  AutomationRulesEngineOperatorValueKindEnum,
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
    valueKind?: AutomationRulesEngineOperatorValueKindEnum;
    valueTypes?: string[];
  };

export type AutomationUpdateRulesEngineOperatorByIdPayload =
  AutomationUpdateRulesEngineOperatorByIdInput & {
    valueKind?: AutomationRulesEngineOperatorValueKindEnum;
    valueTypes?: string[];
  };

export type AutomationUpdateRulesEngineOperatorsPayload =
  AutomationUpdateRulesEngineOperatorsInput & {
    valueKind?: AutomationRulesEngineOperatorValueKindEnum;
    valueTypes?: string[];
  };
